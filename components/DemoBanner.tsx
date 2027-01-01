"use client";
import Link from "next/link";
import { switchUser } from "@/lib/store";
import { useApp } from "./Providers";

// Demo-only strip: one-click logins and the messages page. Not part of the real product.
export default function DemoBanner() {
  const { t } = useApp();
  return (
    <div className="no-print on-brand flex flex-wrap items-center gap-x-5 gap-y-1 bg-ink px-5 py-2 text-sm text-white md:px-10">
      <span><b>{t.demo}.</b> {t.demoNote}</span>
      <div className="flex flex-wrap gap-x-5 md:ms-auto">
        <button onClick={() => switchUser("customer", "/wholesale")} className="cursor-pointer py-1 underline underline-offset-4">{t.demoTrader}</button>
        <button onClick={() => switchUser("owner", "/admin")} className="cursor-pointer py-1 underline underline-offset-4">{t.admin}</button>
        <Link href="/outbox" className="py-1 underline underline-offset-4">{t.outbox}</Link>
      </div>
    </div>
  );
}
