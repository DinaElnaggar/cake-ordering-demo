"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { resetDemo, switchUser } from "@/lib/store";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { me: profile } = useApp();
  const owner = profile?.role === "owner";
  const links: [string, string, boolean][] = [
    ["/admin", "📋 Orders", true],
    ["/admin/products", "🎂 Products", owner],
    ["/admin/categories", "🗂️ Categories", owner],
    ["/admin/customers", "👥 Customers", true],
    ["/admin/admins", "🔑 Admins", owner],
    ["/admin/outbox", "📧 Email outbox", true],
  ];
  return (
    <div className="flex flex-1 flex-col md:flex-row" dir="ltr" lang="en">
      <aside className="no-print border-b border-stone-200 bg-white p-4 md:w-60 md:border-e md:border-b-0">
        <Link href="/admin" className="mb-1 block text-lg font-bold text-brand">🎂 Sweet Layers</Link>
        {profile && (
          <p className="mb-4 text-xs text-stone-500">
            {profile.email ?? profile.phone}<br />
            <span className="badge mt-1 bg-brand/10 text-brand">{profile.role === "owner" ? "Owner" : profile.role === "staff" ? "Order staff" : "Customer"}</span>
          </p>
        )}
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {links.filter(([, , show]) => show).map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 font-semibold hover:bg-stone-100">{label}</Link>
          ))}
          <Link href="/" className="rounded-lg px-3 py-2 text-stone-500 hover:bg-stone-100">↗ View website</Link>
          {profile && <button onClick={() => switchUser("", "/")} className=" cursor-pointer rounded-lg px-3 py-2 text-start text-stone-500 hover:bg-stone-100">Log out</button>}
        </nav>
        {owner && (
          <div className="mt-6 border-t pt-4">
            <button onClick={resetDemo} className="btn-outline btn-sm w-full">↺ Reset demo data</button>
            <p className="mt-1 text-xs text-stone-400">Deletes accounts and orders made in this browser, restores sample data.</p>
          </div>
        )}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
