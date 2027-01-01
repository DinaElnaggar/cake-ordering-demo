"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import type { Product } from "@/lib/db";
import { tr } from "@/lib/dict";

// Search box and category links; renders whichever products match.
export default function CatalogFilter({ children }: { children: (products: Product[]) => React.ReactNode }) {
  const { lang, t, db } = useApp();
  const cat = useSearchParams().get("cat");
  const path = usePathname();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const shown = db.products.filter((p) => !p.is_hidden && (!cat || String(p.category_id) === cat)
    && (!term || `${p.name_en} ${p.name_ar} ${p.flavor_en ?? ""} ${p.flavor_ar ?? ""}`.toLowerCase().includes(term)));
  const chip = (href: string, label: string, on: boolean) => (
    <Link key={href} href={href} scroll={false} aria-current={on ? "true" : undefined}
      className={`py-2 ${on ? "font-semibold text-brand underline decoration-2 underline-offset-8" : "hover:text-brand"}`}>{label}</Link>
  );
  return (
    <>
      <input type="search" className="input max-w-md" placeholder={t.search} aria-label={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
      <nav className="mt-6 mb-12 flex flex-wrap gap-x-7 gap-y-1" aria-label={t.products}>
        {chip(path, t.all, !cat)}
        {db.categories.map((c) => chip(`${path}?cat=${c.id}`, tr(c, "name", lang), cat === String(c.id)))}
      </nav>
      {shown.length ? children(shown) : <p className="py-10 text-lg">{t.noResults}</p>}
    </>
  );
}
