"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { money } from "@/lib/dict";

export default function AdminCustomers() {
  const { db } = useApp();
  if (!useAdmin()) return null;
  const customers = db.profiles.filter((p) => p.role === "customer").reverse().map((p) => ({ ...p, orders: db.orders.filter((o) => o.user_id === p.id) }));
  return (
    <div className="space-y-8">
      <h1 className="text-3xl md:text-4xl">Traders</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-tint"><tr><th className="th">Business</th><th className="th">Contact</th><th className="th">Phone</th><th className="th">Account</th><th className="th">Orders</th><th className="th">Spent</th><th className="th">Joined</th></tr></thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-tint">
                <td className="td"><Link href={`/admin/customers/view?id=${c.id}`} className="font-semibold text-brand hover:underline">{c.business || c.full_name || "—"}</Link></td>
                <td className="td">{c.full_name || "—"}</td>
                <td className="td">{c.phone || "—"}</td>
                <td className="td">{c.pending ? <span className="font-semibold text-brand">Waiting for approval</span> : "Approved"}</td>
                <td className="td">{c.orders.length}</td>
                <td className="td">{money(c.orders.reduce((n, o) => n + o.total, 0), "en")}</td>
                <td className="td">{new Date(c.created_at).toLocaleDateString("en-GB")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
