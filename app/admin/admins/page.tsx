"use client";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { AddAdminForm, AdminRow } from "./AdminForms";

export default function AdminRoles() {
  const { db } = useApp();
  const me = useAdmin(true);
  if (!me) return null;
  const admins = db.profiles.filter((p) => p.role !== "customer").sort((a, b) => a.role.localeCompare(b.role) || a.full_name.localeCompare(b.full_name));
  return (
    <div className="max-w-4xl space-y-4">
      <h1 className="text-2xl font-bold">Admins</h1>
      <div className="card text-sm text-stone-600">
        <p><b>Owner:</b> everything, including products, categories and admins.</p>
        <p><b>Order staff:</b> orders (status, cash collected, print sheet) and the customer list.</p>
      </div>
      <div className="card space-y-3">
        {admins.map((u) => <AdminRow key={u.id} admin={u} isMe={u.id === me.id} />)}
      </div>
      <AddAdminForm />
    </div>
  );
}
