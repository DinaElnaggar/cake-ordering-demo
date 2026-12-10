import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";
import OrderActions from "./OrderActions";

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const { supabase, t } = await requireAdmin();
  const [{ data: o }, { data: emails }] = await Promise.all([
    supabase.from("orders").select("*, order_items(*), profiles(id, full_name, email, phone)").eq("id", id).single(),
    supabase.from("outbox").select("id, subject, to_email, created_at").eq("order_id", id).order("created_at"),
  ]);
  if (!o) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-stone-500">← All orders</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Order #{o.number}</h1>
        <StatusBadge s={o.status} t={t} />
        <PayBadge s={o.payment_status} t={t} />
        <a href={`/admin/orders/print?print=${o.id}`} target="_blank" className="btn-outline btn-sm ms-auto">🖨️ Print warehouse sheet</a>
      </div>
      <OrderActions id={o.id} status={o.status} paymentStatus={o.payment_status} paymentMethod={o.payment_method} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-bold">Items</h2>
          <table className="w-full text-sm">
            <tbody>
              {o.order_items.map((i: Record<string, string | number>) => (
                <tr key={i.id}>
                  <td className="td">{i.qty} ×</td>
                  <td className="td"><b>{i.name_en}</b> · {i.size_en}{i.cake_text && <div className="text-brand">✎ “{i.cake_text}”</div>}</td>
                  <td className="td text-end">{money(Number(i.unit_price) * Number(i.qty), "en")}</td>
                </tr>
              ))}
              <tr><td className="td" colSpan={2}><b>Total</b></td><td className="td text-end font-bold">{money(o.total, "en")}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="card space-y-1 text-sm">
          <h2 className="mb-2 font-bold">Customer & delivery</h2>
          <p><b>Customer:</b> <Link className="text-brand" href={`/admin/customers/${o.profiles?.id}`}>{o.profiles?.full_name || o.profiles?.phone}</Link>{o.profiles?.email && ` (${o.profiles.email})`}</p>
          <p><b>Phone:</b> {o.phone}</p>
          <p><b>Address:</b> {o.address}</p>
          <p><b>Delivery:</b> {o.delivery_date}, {o.time_slot}</p>
          <p><b>Payment:</b> {t.pm[o.payment_method as "cod" | "card"]} · {t.ps[o.payment_status as "paid"]}</p>
          {o.notes && <p><b>Notes:</b> {o.notes}</p>}
          <p className="text-stone-500"><b>Placed:</b> {new Date(o.created_at).toLocaleString("en-GB")}</p>
        </div>
      </div>
      <div className="card">
        <h2 className="mb-2 font-bold">Emails sent for this order</h2>
        {!emails?.length && <p className="text-sm text-stone-500">None yet.</p>}
        <ul className="space-y-1 text-sm">
          {emails?.map((m) => <li key={m.id}>📧 <b>{m.subject}</b> → {m.to_email} <span className="text-stone-400">{new Date(m.created_at).toLocaleTimeString("en-GB")}</span></li>)}
        </ul>
      </div>
    </div>
  );
}
