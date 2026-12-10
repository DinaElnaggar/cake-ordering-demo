import { requireAdmin } from "@/lib/admin";
import { AddAdminForm, AdminRow } from "./AdminForms";

export default async function AdminRoles() {
  const { supabase, profile } = await requireAdmin(true);
  const { data } = await supabase.from("profiles").select("id, email, full_name, phone, role").in("role", ["owner", "staff"]).order("role").order("full_name");
  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Admins</h1>
      <div className="card text-sm text-stone-600">
        <p><b>Owner:</b> everything, including products, categories and admins.</p>
        <p><b>Order staff:</b> orders (status, cash collected, print sheet) and the customer list.</p>
      </div>
      <div className="card space-y-3">
        {data?.map((u) => <AdminRow key={u.id} admin={u} isMe={u.id === profile.id} />)}
      </div>
      <AddAdminForm />
    </div>
  );
}
