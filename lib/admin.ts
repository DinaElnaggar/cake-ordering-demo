import { redirect } from "next/navigation";
import { getSession } from "./supabase/server";
import { dict } from "./dict";

// Page-level guard. RLS in the database is the real enforcement; this keeps people off pages they can't use.
export async function requireAdmin(ownerOnly = false) {
  const s = await getSession();
  if (!s.profile) redirect("/login?next=/admin");
  if (s.profile.role === "customer" || (ownerOnly && s.profile.role !== "owner")) redirect("/admin/denied");
  return { ...s, profile: s.profile, t: dict.en };
}
