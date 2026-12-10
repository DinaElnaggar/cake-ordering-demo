import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import Outbox from "@/components/Outbox";

export default async function OutboxPage() {
  const { t } = await getT();
  const { supabase, user } = await getSession();
  if (!user) return <p className="card">{t.outboxHint} <Link href="/login?next=/outbox" className="font-semibold text-brand">{t.login}</Link></p>;
  return <Outbox supabase={supabase} title={t.outbox} hint={t.outboxHint} empty={t.noEmails} />;
}
