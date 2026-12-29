"use client";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { tr } from "@/lib/dict";
import AddToCart from "./AddToCart";

export default function ProductPage() {
  const id = Number(useSearchParams().get("id"));
  const { lang, t, db, me } = useApp();
  const p = db.products.find((x) => x.id === id && (!x.is_hidden || (me && me.role !== "customer")));
  if (!p) notFound();

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image_url ?? ""} alt={tr(p, "name", lang)} className="aspect-square w-full rounded-2xl object-cover" />
      <div>
        <h1 className="text-3xl font-bold">{tr(p, "name", lang)}</h1>
        <p className="mt-3 text-stone-600">{tr(p, "desc", lang)}</p>
        {p.stock > 0 ? (
          <AddToCart product={p} sizes={p.sizes} />
        ) : (
          <p className="mt-6 rounded-lg bg-red-50 p-4 font-semibold text-red-700">{t.unavailable}</p>
        )}
      </div>
    </div>
  );
}
