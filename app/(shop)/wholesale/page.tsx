"use client";
import Link from "next/link";
import AddToCart from "@/components/AddToCart";
import CatalogFilter from "@/components/CatalogFilter";
import { useApp } from "@/components/Providers";
import { MIN_ORDER } from "@/lib/db";
import { money, tr } from "@/lib/dict";

export default function WholesalePage() {
  const { lang, t, me } = useApp();

  if (!me || me.pending)
    return (
      <div className="wrap section">
        <h1 className="h-page max-w-3xl">{me ? t.reviewTitle : t.orderWholesale}</h1>
        <p className="muted mt-6 max-w-2xl text-lg">{me ? t.reviewText : t.wholesaleVisitor}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          {me ? <Link href="/products" className="btn">{t.browse}</Link> : (
            <>
              <Link href="/login" className="btn">{t.login}</Link>
              <Link href="/register" className="btn-outline">{t.requestAccount}</Link>
            </>
          )}
        </div>
      </div>
    );

  return (
    <div className="wrap py-12 md:py-20">
      <h1 className="h-page">{t.orderWholesale}</h1>
      <p className="muted mt-4 mb-10 text-lg">{t.catalogText.replace("%n", money(MIN_ORDER, lang))}</p>
      <CatalogFilter>
        {(products) => (
          <ul className="line border-t">
            {products.map((p) => (
              <li key={p.id} className="line grid grid-cols-[5.5rem_1fr] gap-x-5 gap-y-5 border-b py-7 lg:grid-cols-[8rem_1fr_28rem] lg:items-center lg:gap-x-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_url} alt="" loading="lazy" className="tint aspect-square w-full object-cover" />
                <div>
                  <h2 className="text-xl"><Link href={`/products/view?id=${p.id}`} className="hover:text-brand">{tr(p, "name", lang)}</Link></h2>
                  <p className="muted mt-1">{p.sizes.map((s) => tr(s, "label", lang)).join(" / ")}</p>
                </div>
                <div className="col-span-2 lg:col-span-1"><AddToCart product={p} /></div>
              </li>
            ))}
          </ul>
        )}
      </CatalogFilter>
    </div>
  );
}
