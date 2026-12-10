import { requireAdmin } from "@/lib/admin";
import Outbox from "@/components/Outbox";

export default async function AdminOutbox() {
  const { supabase, t } = await requireAdmin();
  return <Outbox supabase={supabase} title={t.outbox} hint={t.outboxHint} empty={t.noEmails} />;
}
