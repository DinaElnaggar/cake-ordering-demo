"use client";
import Link from "next/link";
import { setLang, switchUser } from "@/lib/store";
import { useApp } from "./Providers";

// Demo-only strip: one-click logins, outbox, language. Not part of the real product.
export default function DemoBanner() {
  const { lang } = useApp();
  return (
    <div className="no-print bg-ink text-sm text-white" dir="ltr">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-ink">LIVE DEMO</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-white/70">Log in as:</span>
          {[["customer", "Customer"], ["owner", "Owner (admin)"], ["staff", "Order staff"]].map(([role, label]) => (
            <button key={role} onClick={() => switchUser(role, role === "customer" ? "/" : "/admin")} className="cursor-pointer rounded border border-white/30 px-2 py-0.5 hover:bg-white/10">
              {label}
            </button>
          ))}
        </div>
        <Link href="/outbox" className="underline decoration-white/40 hover:decoration-white">Email outbox</Link>
        <button onClick={() => setLang(lang === "ar" ? "en" : "ar")} className="ms-auto cursor-pointer rounded border border-white/30 px-2 py-0.5 hover:bg-white/10">
          {lang === "ar" ? "English" : "العربية"}
        </button>
      </div>
    </div>
  );
}
