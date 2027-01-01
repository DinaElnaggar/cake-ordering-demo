"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { setLang } from "@/lib/store";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { t, me, lang, cart } = useApp();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const count = cart.reduce((n, i) => n + i.qty, 0);
  const countText = count.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
  const links: [string, string][] = [["/products", t.products], ["/about", t.about], ["/contact", t.contact]];
  if (me) links.push(["/orders", t.myOrders], ["/account", t.account]);
  else links.push(["/login", t.login]);
  const other = lang === "ar" ? "en" : "ar";

  return (
    <div className="flex flex-1 flex-col">
      {open && <div className="fixed inset-0 z-10 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} />}
      <header className="no-print line relative z-20 border-b bg-white"
        onKeyDown={(e) => { if (open && e.key === "Escape") { setOpen(false); menuButton.current?.focus(); } }}>
        <div className="wrap flex items-center gap-x-4 py-4 sm:gap-x-7">
          <Link href="/" className="me-auto text-2xl font-bold text-brand lg:me-4">{t.brand}</Link>
          <nav id="menu" aria-label={t.menu} onClick={() => setOpen(false)}
            className={`line absolute inset-x-0 top-full flex-col border-y bg-white px-5 pb-6 md:px-10 lg:static lg:me-auto lg:flex lg:flex-row lg:gap-7 lg:border-0 lg:p-0 ${open ? "flex" : "hidden"}`}>
            {links.map(([href, label]) => <Link key={href} href={href} className="line border-b py-4 text-lg hover:text-brand lg:border-0 lg:py-2 lg:text-base">{label}</Link>)}
            <Link href="/wholesale" className="btn mt-6 sm:hidden">{t.orderWholesale}</Link>
          </nav>
          {count > 0 && (
            <Link href="/cart" aria-label={`${t.cart} (${countText})`} title={t.cart} className="flex min-h-11 min-w-11 items-center justify-center hover:text-brand">
              <span className="relative">
                <svg viewBox="0 0 24 24" className="h-7 w-7 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M2 3h3l2.6 12h11L21 7H6" /><circle cx="9" cy="20" r="1.25" /><circle cx="17.5" cy="20" r="1.25" />
                </svg>
                <span className="absolute -top-2 start-4 min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-medium text-white">{countText}</span>
              </span>
            </Link>
          )}
          <button lang={other} onClick={() => setLang(other)} className="cursor-pointer py-2 hover:text-brand">{other === "ar" ? "عربي" : "English"}</button>
          <button ref={menuButton} aria-label={open ? t.close : t.menu} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}
            className="-me-2 flex h-11 w-11 cursor-pointer items-center justify-center hover:text-brand lg:hidden">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d={open ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} />
            </svg>
          </button>
          <Link href="/wholesale" className="btn max-sm:hidden">{t.orderWholesale}</Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="no-print line border-t">
        <div className="wrap grid gap-10 py-16 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <p className="text-2xl font-bold text-brand">{t.brand}</p>
            <p className="muted mt-3 max-w-sm">{t.productsText}</p>
          </div>
          <nav className="flex flex-col items-start gap-3" aria-label={t.brand}>
            <Link href="/products" className="hover:text-brand">{t.products}</Link>
            <Link href="/about" className="hover:text-brand">{t.about}</Link>
            <Link href="/wholesale" className="hover:text-brand">{t.orderWholesale}</Link>
          </nav>
          <div className="flex flex-col items-start gap-3">
            <Link href="/contact" className="hover:text-brand">{t.contact}</Link>
            <Link href="/privacy" className="hover:text-brand">{t.privacy}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
