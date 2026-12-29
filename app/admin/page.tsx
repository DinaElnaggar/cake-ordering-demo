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
    .filter((o) => (!status || o.status === status) && (!pay || o.payment_status === pay)
      && (!term || String(o.number).includes(term) || `${o.customer?.full_name} ${o.customer?.email} ${o.phone}`.toLowerCase().includes(term)))
    .reverse();

  return (
    <div className="space-y-4">
      <LiveOrders />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Orders</h1>
        <PrintSelected />
      </div>
      <form className="card flex flex-wrap items-end gap-3 p-3">
        <input name="q" defaultValue={term} placeholder="Search # / name / email / phone" className="input max-w-xs" />
        <select name="status" defaultValue={status} className="input w-auto">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t.st[s]}</option>)}
        </select>
        <select name="pay" defaultValue={pay} className="input w-auto">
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
                <td className="td"><Link href={`/admin/orders/view?id=${o.id}`} className="font-bold text-brand">#{o.number}</Link></td>
                <td className="td">{o.customer?.full_name || "—"}<div className="text-xs text-stone-500">{o.customer?.email ?? o.phone}</div></td>
                <td className="td">{o.delivery_date}<div className="text-xs text-stone-500">{o.time_slot}</div></td>
                <td className="td"><StatusBadge s={o.status} t={t} /></td>
                <td className="td"><PayBadge s={o.payment_status} t={t} /> <span className="text-xs text-stone-500">{t.pm[o.payment_method]}</span></td>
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
