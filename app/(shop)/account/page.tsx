"use client";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import { switchUser } from "@/lib/store";
import AccountForms from "./AccountForms";

export default function AccountPage() {
  const { db, t } = useApp();
  const me = useUser("/account");
  if (!me) return null;
  return (
    <div className="wrap py-12 md:py-20">
      <div className="mb-12 flex flex-wrap items-baseline justify-between gap-5">
        <h1 className="h-page">{t.account}</h1>
        <button onClick={() => switchUser("", "/")} className="link">{t.logout}</button>
      </div>
      {me.pending && <p className="tint mb-12 p-6 font-medium">{t.reviewTitle}</p>}
      <AccountForms key={me.id} profile={me} addresses={db.addresses.filter((a) => a.user_id === me.id)} />
    </div>
  );
}
