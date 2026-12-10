"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAccount, normalizePhone } from "@/lib/accounts";
import { dict } from "@/lib/dict";

export type AdminState = { error?: string; ok?: string } | undefined;

const ADMIN_ROLES = ["owner", "staff"];
const isDemoAccount = (email: string | null) => !!email?.endsWith("@sweetlayers.demo");

// Every action re-checks the caller is an owner: server actions are public endpoints.
async function ownerOnly() {
  const { profile } = await getSession();
  return profile?.role === "owner" ? profile : null;
}

async function adminTarget(id: string) {
  const { data } = await createAdminClient().from("profiles").select("id, email, role").eq("id", id).maybeSingle();
  return data && ADMIN_ROLES.includes(data.role) ? data : null;
}

export async function addAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  if (!(await ownerOnly())) return { error: "Only the owner can manage admins." };
  const role = String(fd.get("role"));
  if (!ADMIN_ROLES.includes(role)) return { error: "Choose a role." };
  const get = (k: string) => String(fd.get(k) ?? "");
  const result = await createAccount({ full_name: get("full_name"), phone: get("phone"), email: get("email"), password: get("password") });
  if ("error" in result) return { error: dict.en.err[result.error!] };
  const { error } = await createAdminClient().from("profiles").update({ role }).eq("id", result.id);
  if (error) return { error: error.message };
  revalidatePath("/admin/admins");
  return { ok: `${get("full_name")} added. They can log in with their phone${get("email") ? " or email" : ""} and the password you set.` };
}

export async function updateAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  const me = await ownerOnly();
  if (!me) return { error: "Only the owner can manage admins." };
  const target = await adminTarget(String(fd.get("id")));
  if (!target) return { error: "Admin not found." };
  const role = String(fd.get("role"));
  const full_name = String(fd.get("full_name") ?? "").trim();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!ADMIN_ROLES.includes(role)) return { error: "Choose a role." };
  if (!full_name) return { error: dict.en.err.nameRequired };
  if (!/^\d{8,15}$/.test(phone)) return { error: dict.en.err.invalidPhone };
  if (role !== target.role && target.id === me.id) return { error: "You can't change your own role." };
  if (role !== target.role && isDemoAccount(target.email)) return { error: "Demo accounts keep their role so the demo logins keep working." };
  const { error } = await createAdminClient().from("profiles").update({ full_name, phone, role }).eq("id", target.id);
  if (error) return { error: error.code === "23505" ? dict.en.err.phoneTaken : error.message };
  revalidatePath("/admin/admins");
  return { ok: "Saved." };
}

export async function deleteAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  const me = await ownerOnly();
  if (!me) return { error: "Only the owner can manage admins." };
  const target = await adminTarget(String(fd.get("id")));
  if (!target) return { error: "Admin not found." };
  if (target.id === me.id) return { error: "You can't delete your own account." };
  if (isDemoAccount(target.email)) return { error: "Demo accounts can't be deleted." };
  const { error } = await createAdminClient().auth.admin.deleteUser(target.id); // profile is removed by cascade
  if (error) return { error: error.message };
  revalidatePath("/admin/admins");
  return { ok: "Deleted." };
}
