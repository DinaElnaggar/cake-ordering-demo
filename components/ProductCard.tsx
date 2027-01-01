"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import type { Product } from "@/lib/db";
import { tr } from "@/lib/dict";

export default function ProductCard({ p }: { p: Product }) {
  const { lang, t } = useApp();
  return (
    <Link href={`/products/view?id=${p.id}`} className="group tile">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image_url} alt="" loading="lazy" className="tint aspect-[4/3] w-full object-cover" />
      <div className="tile-body">
        <h3 className="text-xl">{tr(p, "name", lang)}</h3>
        <p className="muted mt-1 mb-4">{tr(p, "desc", lang)}</p>
        <span className="mt-auto text-brand underline underline-offset-4 group-hover:text-brand-dark">{t.details}</span>
      </div>
    </Link>
  );
}
