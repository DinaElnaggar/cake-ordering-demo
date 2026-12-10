import Link from "next/link";
import { demoLogin, setLang } from "@/app/actions";
import { getT } from "@/lib/i18n";

// Demo-only strip: one-click logins, outbox, language. Not part of the real product.
export default async function DemoBanner() {
  const { lang } = await getT();
  return (
    <div className="no-print bg-ink text-sm text-white" dir="ltr">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-ink">LIVE DEMO</span>
        <form action={demoLogin} className="flex flex-wrap items-center gap-2">
          <span className="text-white/70">Log in as:</span>
          {[["customer", "Customer"], ["owner", "Owner (admin)"], ["staff", "Order staff"]].map(([role, label]) => (
            <button key={role} name="role" value={role} className="cursor-pointer rounded border border-white/30 px-2 py-0.5 hover:bg-white/10">
              {label}
            </button>
          ))}
        </form>
        <Link href="/outbox" className="underline decoration-white/40 hover:decoration-white">Email outbox</Link>
        <form action={setLang} className="ms-auto">
          <button name="lang" value={lang === "ar" ? "en" : "ar"} className="cursor-pointer rounded border border-white/30 px-2 py-0.5 hover:bg-white/10">
            {lang === "ar" ? "English" : "العربية"}
          </button>
        </form>
      </div>
    </div>
  );
}
