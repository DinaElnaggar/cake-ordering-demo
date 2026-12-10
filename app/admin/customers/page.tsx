import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/dict";

export default async function AdminCustomers() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("profiles").select("*, orders(total)").eq("role", "customer").order("created_at", { ascending: false });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Customers</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Phone</th><th className="th">Orders</th><th className="th">Spent</th><th className="th">Joined</th></tr></thead>
          <tbody>
            {data?.map((c) => (
              <tr key={c.id} className="hover:bg-stone-50">
                <td className="td"><Link href={`/admin/customers/${c.id}`} className="font-semibold text-brand">{c.full_name || "—"}</Link></td>
                <td className="td">{c.email ?? "—"}</td>
                <td className="td">{c.phone || "—"}</td>
                <td className="td">{c.orders.length}</td>
                <td className="td">{money(c.orders.reduce((n: number, o: { total: number }) => n + Number(o.total), 0), "en")}</td>
                <td className="td">{new Date(c.created_at).toLocaleDateString("en-GB")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
