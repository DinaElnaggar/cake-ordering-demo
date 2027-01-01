"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import Outbox from "@/components/Outbox";

export default function OutboxPage() {
  const { t, me } = useApp();
  if (!me) return <p className="wrap section text-lg">{t.outboxHint} <Link href="/login?next=/outbox" className="link">{t.login}</Link></p>;
  return <div className="wrap py-12 md:py-20"><Outbox title={t.outbox} hint={t.outboxHint} empty={t.noEmails} /></div>;
}
