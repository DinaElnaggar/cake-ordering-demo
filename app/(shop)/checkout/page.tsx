import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import CheckoutForm from "./CheckoutForm";

export default async function CheckoutPage() {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect("/login?next=/checkout");
  const { data: addresses } = await supabase.from("addresses").select("*").order("created_at");
  return <CheckoutForm addresses={addresses ?? []} phone={profile?.phone ?? ""} />;
}
