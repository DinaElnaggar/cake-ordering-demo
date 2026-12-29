import { createAccount, isPhone, normalizePhone, phoneTaken } from "@/lib/accounts";
import type { Db, Role } from "@/lib/db";
import { dict } from "@/lib/dict";
import { errorText, getSnapshot, mutate } from "@/lib/store";

export type AdminState = { error?: string; ok?: string } | undefined;

const isDemoAccount = (email: string | null) => !!email?.endsWith("@sweetlayers.demo");
const roleOf = (fd: FormData): Role => (fd.get("role") === "owner" ? "owner" : "staff");

function adminTarget(db: Db, id: string) {
  const target = db.profiles.find((p) => p.id === id && p.role !== "customer");
  if (!target) throw new Error("Admin not found.");
  return target;
}

export async function addAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  const get = (k: string) => String(fd.get(k) ?? "");
  try {
    const result = await createAccount({ full_name: get("full_name"), phone: get("phone"), email: get("email"), password: get("password") }, roleOf(fd));
    if ("error" in result) return { error: dict.en.err[result.error] };
    return { ok: `${get("full_name")} added. They can log in with their phone${get("email") ? " or email" : ""} and the password you set.` };
  } catch (e) {
    return { error: errorText(e) };
  }
}

export async function updateAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  const role = roleOf(fd);
  const full_name = String(fd.get("full_name") ?? "").trim();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!full_name) return { error: dict.en.err.nameRequired };
  if (!isPhone(phone)) return { error: dict.en.err.invalidPhone };
  try {
    mutate((db) => {
      const target = adminTarget(db, String(fd.get("id")));
      if (role !== target.role && target.id === getSnapshot().userId) throw new Error("You can't change your own role.");
      if (role !== target.role && isDemoAccount(target.email)) throw new Error("Demo accounts keep their role so the demo logins keep working.");
      if (phoneTaken(db, phone, target.id)) throw new Error(dict.en.err.phoneTaken);
      Object.assign(target, { full_name, phone, role });
    });
    return { ok: "Saved." };
  } catch (e) {
    return { error: errorText(e) };
  }
}

export async function deleteAdmin(_: AdminState, fd: FormData): Promise<AdminState> {
  try {
    mutate((db) => {
      const target = adminTarget(db, String(fd.get("id")));
      if (target.id === getSnapshot().userId) throw new Error("You can't delete your own account.");
      if (isDemoAccount(target.email)) throw new Error("Demo accounts can't be deleted.");
      db.profiles = db.profiles.filter((p) => p !== target);
      // Same as the old database cascade: their own orders and addresses go too.
      db.orders = db.orders.filter((o) => o.user_id !== target.id);
      db.addresses = db.addresses.filter((a) => a.user_id !== target.id);
    });
    return { ok: "Deleted." };
  } catch (e) {
    return { error: errorText(e) };
  }
}
