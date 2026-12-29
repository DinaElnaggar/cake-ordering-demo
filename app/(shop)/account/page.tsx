"use client";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import AccountForms from "./AccountForms";

export default function AccountPage() {
  const { db } = useApp();
  const me = useUser("/account");
  if (!me) return null;
  return <AccountForms key={me.id} profile={me} addresses={db.addresses.filter((a) => a.user_id === me.id)} />;
}
