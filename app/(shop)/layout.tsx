import Link from "next/link";
import { getSession } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import { logout } from "@/app/actions";
import CartLink from "@/components/CartLink";

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const { t } = await getT();
  const { profile } = await getSession();
  return (
    <>
      <header className="no-print border-b border-stone-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="text-xl font-bold text-brand">🎂 {t.brand}</Link>
          <div className="ms-auto flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
            <Link href="/">{t.home}</Link>
            <CartLink />
            {profile ? (
              <>
                <Link href="/orders">{t.myOrders}</Link>
                <Link href="/account">{t.account}</Link>
                {profile.role !== "customer" && <Link href="/admin" className="text-brand">{t.admin}</Link>}
                <form action={logout}><button className="cursor-pointer text-stone-500">{t.logout}</button></form>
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
