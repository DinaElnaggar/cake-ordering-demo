import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money, STATUSES } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";
import LiveOrders from "./LiveOrders";
import PrintSelected from "./PrintSelected";

export default async function AdminOrders({ searchParams }: PageProps<"/admin">) {
  const { status, pay, q } = await searchParams;
  const { supabase, t } = await requireAdmin();
  let query = supabase.from("orders").select("*, profiles(full_name, email)").order("created_at", { ascending: false });
  if (typeof status === "string" && status) query = query.eq("status", status);
  if (typeof pay === "string" && pay) query = query.eq("payment_status", pay);
  const { data } = await query;
  // shortcut: search filters in memory, fine for demo volumes; move to SQL (ilike / full-text) for production.
  const term = typeof q === "string" ? q.trim().toLowerCase() : "";
  const orders = (data ?? []).filter((o) =>
    !term || String(o.number).includes(term) || `${o.profiles?.full_name} ${o.profiles?.email} ${o.phone}`.toLowerCase().includes(term));

  return (
    <div className="space-y-4">
      <LiveOrders />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Orders</h1>
        <PrintSelected />
      </div>
      <form className="card flex flex-wrap items-end gap-3 p-3">
        <input name="q" defaultValue={term} placeholder="Search # / name / email / phone" className="input max-w-xs" />
        <select name="status" defaultValue={typeof status === "string" ? status : ""} className="input w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t.st[s]}</option>)}
        </select>
        <select name="pay" defaultValue={typeof pay === "string" ? pay : ""} className="input w-auto">
          <option value="">All payments</option>
          {(["unpaid", "paid", "failed"] as const).map((s) => <option key={s} value={s}>{t.ps[s]}</option>)}
        </select>
        <button className="btn">Filter</button>
        <Link href="/admin" className="text-sm text-stone-500">Clear</Link>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50">
            <tr><th className="th w-8"></th><th className="th">#</th><th className="th">Customer</th><th className="th">Delivery</th><th className="th">Status</th><th className="th">Payment</th><th className="th text-end">Total</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-stone-50">
                <td className="td"><input type="checkbox" name="print" value={o.id} aria-label={`Select order ${o.number}`} form="print-form" /></td>
                <td className="td"><Link href={`/admin/orders/${o.id}`} className="font-bold text-brand">#{o.number}</Link></td>
                <td className="td">{o.profiles?.full_name || "—"}<div className="text-xs text-stone-500">{o.profiles?.email ?? o.phone}</div></td>
                <td className="td">{o.delivery_date}<div className="text-xs text-stone-500">{o.time_slot}</div></td>
                <td className="td"><StatusBadge s={o.status} t={t} /></td>
                <td className="td"><PayBadge s={o.payment_status} t={t} /> <span className="text-xs text-stone-500">{t.pm[o.payment_method as "cod" | "card"]}</span></td>
                <td className="td text-end font-semibold">{money(o.total, "en")}</td>
              </tr>
            ))}
            {!orders.length && <tr><td className="td text-center text-stone-500" colSpan={7}>No orders match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
