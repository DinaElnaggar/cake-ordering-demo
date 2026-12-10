import { requireAdmin } from "@/lib/admin";
import RoleSelect from "./RoleSelect";

export default async function AdminRoles() {
  const { supabase, profile } = await requireAdmin(true);
  const { data } = await supabase.from("profiles").select("id, email, full_name, role").order("role").order("email");
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Admins & roles</h1>
      <div className="card text-sm text-stone-600">
        <p><b>Owner:</b> everything, including products, categories and roles.</p>
        <p><b>Order staff:</b> orders (status, cash collected, print sheet) and customer list only.</p>
        <p><b>Customer:</b> shop only. Promote a registered user to give them dashboard access.</p>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">User</th><th className="th">Role</th></tr></thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id}>
                <td className="td"><b>{u.full_name || "—"}</b><div className="text-stone-500">{u.email}</div></td>
                <td className="td">{u.id === profile.id ? <span className="font-semibold">Owner (you)</span> : <RoleSelect id={u.id} role={u.role} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
