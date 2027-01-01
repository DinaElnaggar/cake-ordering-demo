"use client";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { dict, money } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";
import OrderActions from "./OrderActions";

export default function AdminOrder() {
  const id = useSearchParams().get("id");
  const { db } = useApp();
  const t = dict.en; // the dashboard is English only
  if (!useAdmin()) return null;
  const o = db.orders.find((x) => x.id === id);
  if (!o) notFound();
  const customer = db.profiles.find((p) => p.id === o.user_id);
  const emails = db.outbox.filter((m) => m.order_id === id);

  return (
    <div className="space-y-8">
      <Link href="/admin" className="link mb-4 inline-block">All orders</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl md:text-4xl">Order {o.number}</h1>
        <StatusBadge s={o.status} t={t} />
        <PayBadge s={o.payment_status} t={t} />
        <Link href={`/admin/orders/print?print=${o.id}`} target="_blank" rel="opener" className="btn-outline btn-sm ms-auto">Print warehouse sheet</Link>
      </div>
      <OrderActions id={o.id} status={o.status} paymentStatus={o.payment_status} paymentMethod={o.payment_method} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 text-xl">Items</h2>
          <table className="w-full">
            <tbody>
              {o.items.map((i) => (
                <tr key={i.id}>
                  <td className="td whitespace-nowrap">{i.qty} ×</td>
                  <td className="td"><b>{i.name_en}</b> · {i.size_en}{i.cake_text && <div className="text-brand">Note: {i.cake_text}</div>}</td>
                  <td className="td text-end whitespace-nowrap">{money(i.unit_price * i.qty, "en")}</td>
                </tr>
              ))}
              <tr><td className="td" colSpan={2}><b>Total</b></td><td className="td text-end font-bold whitespace-nowrap">{money(o.total, "en")}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="card space-y-1 text-sm">
          <h2 className="mb-4 text-xl">Trader and delivery</h2>
          <p><b>Trader:</b> <Link className="text-brand" href={`/admin/customers/view?id=${o.user_id}`}>{customer?.business || customer?.full_name || customer?.phone}</Link>{customer?.email && ` (${customer.email})`}</p>
          <p><b>Phone:</b> {o.phone}</p>
          <p><b>Address:</b> {o.address}</p>
          <p><b>Delivery:</b> {o.delivery_date}, {o.time_slot}</p>
          <p><b>Payment:</b> {t.pm[o.payment_method]} · {t.ps[o.payment_status]}</p>
          {o.notes && <p><b>Notes:</b> {o.notes}</p>}
          <p className="text-muted"><b>Placed:</b> {new Date(o.created_at).toLocaleString("en-GB")}</p>
        </div>
      </div>
      <div className="card">
        <h2 className="mb-4 text-xl">Messages sent for this order</h2>
        {!emails.length && <p className="text-sm text-muted">None yet.</p>}
        <ul className="space-y-1 text-sm">
          {emails.map((m) => <li key={m.id}><b>{m.subject}</b> to {m.to_email} <span className="text-muted">at {new Date(m.created_at).toLocaleTimeString("en-GB")}</span></li>)}
        </ul>
      </div>
    </div>
  );
}
