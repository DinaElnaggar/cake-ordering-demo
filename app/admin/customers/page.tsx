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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Customers</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th><th className="th">Orders</th><th className="th">Spent</th><th className="th">Joined</th></tr></thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-stone-50">
                <td className="td"><Link href={`/admin/customers/view?id=${c.id}`} className="font-semibold text-brand">{c.full_name || "—"}</Link></td>
                <td className="td">{c.email ?? "—"}</td>
                <td className="td">{c.phone || "—"}</td>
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
