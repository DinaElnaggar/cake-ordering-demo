"use client";
import { useState } from "react";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/components/Providers";
import { tr } from "@/lib/dict";

export default function ProductPage() {
  const id = Number(useSearchParams().get("id"));
  const { lang, t, db, me } = useApp();
  const [copied, setCopied] = useState(false);
  const p = db.products.find((x) => x.id === id && (!x.is_hidden || (me && me.role !== "customer")));
  if (!p) notFound();
  const category = db.categories.find((c) => c.id === p.category_id);
  const more = db.products.filter((x) => x.category_id === p.category_id && x.id !== p.id && !x.is_hidden).slice(0, 3);
  const facts = [
    [t.flavor, tr(p, "flavor", lang)], [t.shelf, tr(p, "shelf", lang)], [t.storage, tr(p, "storage", lang)],
    [t.packaging, p.sizes.map((s) => tr(s, "label", lang)).join(" / ")],
  ].filter(([, v]) => v);

  return (
    <div className="wrap py-10 md:py-20">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image_url} alt={tr(p, "name", lang)} className="tint aspect-square w-full object-cover" />
        <div className="lg:py-6">
          <h1 className="h-page">{tr(p, "name", lang)}</h1>
          <p className="muted mt-5 text-lg">{tr(p, "desc", lang)}</p>
          <dl className="line mt-10 border-t">
            {facts.map(([k, v]) => (
              <div key={k} className="line grid grid-cols-[8rem_1fr] gap-4 border-b py-4"><dt className="muted">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <div className="mt-10">
            {me && !me.pending ? <AddToCart key={p.id} product={p} /> : (
              <>
                <p className="mb-5">{t.priceHidden}</p>
                <Link href="/wholesale" className="btn">{t.orderWholesale}</Link>
              </>
            )}
          </div>
          <button className="link mt-8" onClick={() => navigator.clipboard.writeText(location.href).then(() => setCopied(true), () => {})}>
            <span role="status">{copied ? t.copied : t.share}</span>
          </button>
        </div>
      </div>
      {category && more.length > 0 && (
        <section className="pt-24 md:pt-32">
          <h2 className="h-section mb-12">{t.moreIn} {tr(category, "name", lang)}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      )}
    </div>
  );
}
