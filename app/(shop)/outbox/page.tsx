"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import Outbox from "@/components/Outbox";

export default function OutboxPage() {
  const { t, me } = useApp();
  if (!me) return <p className="card">{t.outboxHint} <Link href="/login?next=/outbox" className="font-semibold text-brand">{t.login}</Link></p>;
  return <Outbox title={t.outbox} hint={t.outboxHint} empty={t.noEmails} />;
}
