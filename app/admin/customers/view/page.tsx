"use client";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { dict, money } from "@/lib/dict";
import { mutate } from "@/lib/store";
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
    <div className="space-y-8">
      <Link href="/admin/customers" className="link mb-4 inline-block">All traders</Link>
      <div className="card">
        <h1 className="text-3xl md:text-4xl">{c.business || c.full_name || c.email}</h1>
        {c.business && <p className="mt-3">{c.full_name}</p>}
        <p className="text-muted">{c.phone || "no phone"}, {c.email ?? "no email"}</p>
        {c.whatsapp && <p className="text-muted">WhatsApp: {c.whatsapp}{c.consent_at ? `, agreed to updates on ${new Date(c.consent_at).toLocaleDateString("en-GB")}` : ""}</p>}
        {db.addresses.filter((a) => a.user_id === id).map((a) => (
          <p key={a.id} className="mt-1 text-sm text-muted">{a.label} {a.address}, {a.city}</p>
        ))}
        {c.pending && (
          <div className="mt-6 border-t border-line pt-6">
            <p className="mb-4">This account is waiting for approval and cannot order yet.</p>
            <button className="btn" onClick={() => mutate((d) => { d.profiles.find((p) => p.id === c.id)!.pending = false; })}>Approve account</button>
          </div>
        )}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-tint"><tr><th className="th">Order</th><th className="th">Placed</th><th className="th">Status</th><th className="th">Payment</th><th className="th text-end">Total</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="td"><Link href={`/admin/orders/view?id=${o.id}`} className="font-semibold text-brand hover:underline">{o.number}</Link></td>
                <td className="td">{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                <td className="td"><StatusBadge s={o.status} t={t} /></td>
                <td className="td"><PayBadge s={o.payment_status} t={t} /></td>
                <td className="td text-end">{money(o.total, "en")}</td>
              </tr>
            ))}
            {!orders.length && <tr><td className="td text-muted" colSpan={5}>No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
