"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { switchUser } from "@/lib/store";
import CartLink from "@/components/CartLink";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  const { t, me } = useApp();
  return (
    <>
      <header className="no-print border-b border-stone-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="text-xl font-bold text-brand">🎂 {t.brand}</Link>
          <div className="ms-auto flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
            <Link href="/">{t.home}</Link>
            <CartLink />
            {me ? (
              <>
                <Link href="/orders">{t.myOrders}</Link>
                <Link href="/account">{t.account}</Link>
                {me.role !== "customer" && <Link href="/admin" className="text-brand">{t.admin}</Link>}
                <button onClick={() => switchUser("", "/")} className="cursor-pointer text-stone-500">{t.logout}</button>
              </>
            ) : (
              <Link href="/login" className="btn btn-sm">{t.login}</Link>
            )}
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="no-print border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        © {t.brand} · Demo
      </footer>
    </>
  );
}
