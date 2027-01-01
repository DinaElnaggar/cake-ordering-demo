"use client";
import { useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { setLang } from "@/lib/store";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { t, me, lang, cart } = useApp();
  const [open, setOpen] = useState(false);
  const count = cart.reduce((n, i) => n + i.qty, 0);
  const links: [string, string][] = [["/products", t.products], ["/about", t.about], ["/contact", t.contact]];
  if (me) links.push(["/orders", t.myOrders], ["/account", t.account]);
  else links.push(["/login", t.login]);
  const other = lang === "ar" ? "en" : "ar";

  return (
    <div className="flex flex-1 flex-col">
      <header className="no-print line border-b bg-white">
        <div className="wrap flex flex-wrap items-center gap-x-4 py-4 sm:gap-x-7">
          <Link href="/" className="me-auto text-2xl font-bold text-brand lg:me-4">{t.brand}</Link>
          <nav id="menu" aria-label={t.menu} onClick={() => setOpen(false)}
            className={`order-last w-full flex-col pt-4 lg:order-none lg:me-auto lg:flex lg:w-auto lg:flex-row lg:gap-7 lg:pt-0 ${open ? "flex" : "hidden"}`}>
            {links.map(([href, label]) => <Link key={href} href={href} className="py-3 hover:text-brand lg:py-2">{label}</Link>)}
          </nav>
          {count > 0 && <Link href="/cart" className="py-2 hover:text-brand">{t.cart} ({count.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")})</Link>}
          <button lang={other} onClick={() => setLang(other)} className="cursor-pointer py-2 hover:text-brand">{other === "ar" ? "عربي" : "English"}</button>
          <button className="cursor-pointer py-2 hover:text-brand lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? t.close : t.menu}</button>
          <Link href="/wholesale" className="btn max-sm:order-last max-sm:mt-3 max-sm:w-full">{t.orderWholesale}</Link>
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
