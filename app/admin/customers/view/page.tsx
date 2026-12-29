"use client";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { dict, money } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";

export default function AdminCustomer() {
  const id = useSearchParams().get("id");
  const { db } = useApp();
  const t = dict.en; // the dashboard is English only
  if (!useAdmin()) return null;
  const c = db.profiles.find((p) => p.id === id);
  if (!c) notFound();
  const orders = db.orders.filter((o) => o.user_id === id).reverse();
  return (
    <div className="space-y-6">
      <Link href="/admin/customers" className="text-sm text-stone-500">← All customers</Link>
      <div className="card">
        <h1 className="text-2xl font-bold">{c.full_name || c.email}</h1>
        <p className="text-stone-600">{c.phone || "no phone"} · {c.email ?? "no email"}</p>
        {db.addresses.filter((a) => a.user_id === id).map((a) => (
          <p key={a.id} className="mt-1 text-sm text-stone-500">📍 {a.label} {a.address}, {a.city}</p>
        ))}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">#</th><th className="th">Placed</th><th className="th">Status</th><th className="th">Payment</th><th className="th text-end">Total</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="td"><Link href={`/admin/orders/view?id=${o.id}`} className="font-bold text-brand">#{o.number}</Link></td>
                <td className="td">{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                <td className="td"><StatusBadge s={o.status} t={t} /></td>
                <td className="td"><PayBadge s={o.payment_status} t={t} /></td>
                <td className="td text-end">{money(o.total, "en")}</td>
              </tr>
            ))}
            {!orders.length && <tr><td className="td text-stone-500" colSpan={5}>No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
