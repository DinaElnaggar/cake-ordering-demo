"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { dict, money, STATUSES } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";
import LiveOrders from "./LiveOrders";
import PrintSelected from "./PrintSelected";

export default function AdminOrders() {
  const params = useSearchParams();
  const { db } = useApp();
  const t = dict.en; // the dashboard is English only
  if (!useAdmin()) return null;
  const status = params.get("status") ?? "";
  const pay = params.get("pay") ?? "";
  const term = (params.get("q") ?? "").trim().toLowerCase();
  const orders = db.orders
    .map((o) => ({ ...o, customer: db.profiles.find((p) => p.id === o.user_id) }))
    .filter((o) => (!status || o.status === status) && (!pay || (o.payment_status === pay && (pay !== "unpaid" || o.status !== "cancelled")))
      && (!term || String(o.number).includes(term) || `${o.customer?.business} ${o.customer?.full_name} ${o.customer?.email} ${o.phone}`.toLowerCase().includes(term)))
    .reverse();
  const queues: [string, string, number][] = [
    ["New orders", "status=received", db.orders.filter((o) => o.status === "received").length],
    ["Being prepared", "status=preparing", db.orders.filter((o) => o.status === "preparing").length],
    ["Out for delivery", "status=out", db.orders.filter((o) => o.status === "out").length],
    ["Uncollected amounts", "pay=unpaid", db.orders.filter((o) => o.payment_status === "unpaid" && o.status !== "cancelled").length],
  ];

  return (
    <div className="space-y-8">
      <LiveOrders />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl md:text-4xl">Orders</h1>
        <PrintSelected />
      </div>
      <nav aria-label="Orders that need action" className="flex flex-wrap gap-x-10 gap-y-4">
        {queues.map(([label, query, n]) => (
          <Link key={query} href={`/admin?${query}`} aria-current={params.toString() === query ? "true" : undefined}
            className={`py-1 text-lg hover:text-brand ${params.toString() === query ? "font-semibold text-brand underline decoration-2 underline-offset-8" : ""}`}>{label} ({n})</Link>
        ))}
      </nav>
      <form key={params.toString()} className="flex flex-wrap items-center gap-4">
        <input name="q" defaultValue={term} placeholder="Order number, trader or phone" aria-label="Search orders" className="input max-w-64" />
        <select name="status" aria-label="Status" defaultValue={status} className="input w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t.st[s]}</option>)}
        </select>
        <select name="pay" aria-label="Payment" defaultValue={pay} className="input w-auto">
          <option value="">All payments</option>
          {(["unpaid", "paid", "failed"] as const).map((s) => <option key={s} value={s}>{t.ps[s]}</option>)}
        </select>
        <button className="btn">Filter</button>
        <Link href="/admin" className="link">Clear</Link>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-tint">
            <tr><th className="th w-8"></th><th className="th">Order</th><th className="th">Trader</th><th className="th">Delivery</th><th className="th">Status</th><th className="th">Payment</th><th className="th text-end">Total</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-tint">
                <td className="td"><input type="checkbox" name="print" value={o.id} aria-label={`Select order ${o.number}`} form="print-form" /></td>
                <td className="td"><Link href={`/admin/orders/view?id=${o.id}`} className="font-semibold text-brand hover:underline">{o.number}</Link></td>
                <td className="td">{o.customer?.business || o.customer?.full_name || "—"}<div className="text-sm text-muted">{o.phone}</div></td>
                <td className="td whitespace-nowrap">{o.delivery_date}<div className="text-sm text-muted">{o.time_slot}</div></td>
                <td className="td whitespace-nowrap"><StatusBadge s={o.status} t={t} /></td>
                <td className="td"><PayBadge s={o.payment_status} t={t} /><span className="block text-sm text-muted">{t.pm[o.payment_method]}</span></td>
                <td className="td text-end font-semibold whitespace-nowrap">{money(o.total, "en")}</td>
              </tr>
            ))}
            {!orders.length && <tr><td className="td text-center text-muted" colSpan={7}>No orders match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
