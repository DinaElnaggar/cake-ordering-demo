"use client";
import { useActionState } from "react";
import { addAdmin, deleteAdmin, updateAdmin, type AdminState } from "./actions";

type Admin = { id: string; email: string | null; full_name: string | null; phone: string | null; role: string };

const Message = ({ state }: { state: AdminState }) =>
  state?.error ? <p className="text-sm text-red-700">{state.error}</p> : state?.ok ? <p className="text-sm text-emerald-700">{state.ok}</p> : null;

const RoleSelect = ({ value, disabled }: { value?: string; disabled?: boolean }) => (
  <select name="role" defaultValue={value ?? "staff"} disabled={disabled} className="input w-auto" aria-label="Role">
    <option value="staff">Order staff</option>
    <option value="owner">Owner</option>
  </select>
);

export function AdminRow({ admin, isMe }: { admin: Admin; isMe: boolean }) {
  const [saveState, save, saving] = useActionState(updateAdmin, undefined);
  const [delState, remove, deleting] = useActionState(deleteAdmin, undefined);
  return (
    <div className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
      <form action={save} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={admin.id} />
        <input name="full_name" defaultValue={admin.full_name ?? ""} required aria-label="Name" className="input w-44 flex-1" />
        <input name="phone" type="tel" dir="ltr" defaultValue={admin.phone ?? ""} required aria-label="Phone" className="input w-36" />
        {/* A disabled select isn't submitted, so send the current role alongside it. */}
        {isMe && <input type="hidden" name="role" value={admin.role} />}
        <RoleSelect value={admin.role} disabled={isMe} />
        <button className="btn-outline btn-sm" disabled={saving}>{saving ? "…" : "Save"}</button>
        {!isMe && (
          <button formAction={remove} className="cursor-pointer text-sm text-red-700" disabled={deleting}
            onClick={(e) => { if (!confirm(`Delete ${admin.full_name || admin.phone}? They will no longer be able to log in.`)) e.preventDefault(); }}>
            Delete
          </button>
        )}
      </form>
      <p className="mt-1 text-xs text-stone-500">{admin.email ?? "no email"}{isMe && " · you"}</p>
      <Message state={saveState} />
      <Message state={delState} />
    </div>
  );
}

export function AddAdminForm() {
  const [state, action, busy] = useActionState(addAdmin, undefined);
  return (
    <form action={action} className="card space-y-3">
      <h2 className="font-bold">Add an admin</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="full_name" required placeholder="Full name" className="input" />
        <input name="phone" type="tel" dir="ltr" required placeholder="Phone" className="input" />
        <input name="email" type="email" placeholder="Email (optional)" className="input" />
        <input name="password" type="password" required minLength={6} placeholder="Password (min 6)" autoComplete="new-password" className="input" />
        <RoleSelect />
      </div>
      <button className="btn" disabled={busy}>{busy ? "Adding…" : "Add admin"}</button>
      <Message state={state} />
    </form>
  );
}
