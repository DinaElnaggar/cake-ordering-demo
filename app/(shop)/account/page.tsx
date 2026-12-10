import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import AccountForms from "./AccountForms";

export default async function AccountPage() {
  const { supabase, user, profile } = await getSession();
  if (!user || !profile) redirect("/login?next=/account");
  const { data: addresses } = await supabase.from("addresses").select("*").eq("user_id", user.id).order("created_at");
  return <AccountForms profile={profile} addresses={addresses ?? []} />;
}
