"use client";
import { dict } from "@/lib/dict";
import { useAdmin } from "@/lib/guard";
import Outbox from "@/components/Outbox";

export default function AdminOutbox() {
  const t = dict.en; // the dashboard is English only
  if (!useAdmin()) return null;
  return <Outbox title={t.outbox} hint={t.outboxHint} empty={t.noEmails} />;
}
