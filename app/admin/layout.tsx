"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/Providers";
import { resetDemo, switchUser } from "@/lib/store";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { me: profile } = useApp();
  const path = usePathname();
  const owner = profile?.role === "owner";
  const links: [string, string, boolean][] = [
    ["/admin", "Orders", true],
    ["/admin/customers", "Traders", true],
    ["/admin/products", "Products", owner],
    ["/admin/categories", "Categories", owner],
    ["/admin/admins", "Admins", owner],
    ["/admin/outbox", "Messages", true],
  ];
  const isOn = (href: string) => (href === "/admin" ? /^\/admin\/?(orders|$)/.test(path) : path.startsWith(href));
  return (
    <div className="flex flex-1 flex-col lg:flex-row" dir="ltr" lang="en">
      <aside className="no-print border-b border-line px-5 py-6 lg:w-64 lg:shrink-0 lg:border-e lg:border-b-0 lg:px-8 lg:py-10">
        <Link href="/admin" className="text-2xl font-bold text-brand">Mazaq</Link>
        {profile && <p className="mt-1 text-sm text-muted">{profile.full_name}, {profile.role === "owner" ? "owner" : profile.role === "staff" ? "order staff" : "trader"}</p>}
        <nav aria-label="Dashboard" className="mt-5 flex flex-wrap gap-x-6 gap-y-1 lg:mt-10 lg:flex-col lg:gap-3">
          {links.filter(([, , show]) => show).map(([href, label]) => (
            <Link key={href} href={href} aria-current={isOn(href) ? "page" : undefined}
              className={`py-2 ${isOn(href) ? "font-semibold text-brand underline decoration-2 underline-offset-8" : "hover:text-brand"}`}>{label}</Link>
          ))}
        </nav>
        <div className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-3 border-t border-line pt-5 text-sm lg:mt-10 lg:flex-col lg:pt-8">
          <Link href="/" className="hover:text-brand">View website</Link>
          {profile && <button onClick={() => switchUser("", "/")} className="cursor-pointer hover:text-brand">Log out</button>}
          {owner && (
            <button className="cursor-pointer text-start hover:text-brand"
              onClick={() => { if (confirm("Delete the accounts and orders made in this browser and restore the sample data?")) resetDemo(); }}>Reset demo data</button>
          )}
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-10 md:px-10 lg:px-14 lg:py-14">{children}</main>
    </div>
  );
}
