"use client";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/components/Providers";
import { photo } from "@/lib/db";

export default function AboutPage() {
  const { t, db } = useApp();
  return (
    <>
      <div className="wrap py-16 md:py-24">
        <h1 className="h-page max-w-4xl">{t.aboutTitle}</h1>
        <p className="muted mt-6 max-w-2xl text-lg">{t.aboutShort}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo("1587293852726-70cdb56c2866", 2000)} alt="" className="h-72 w-full object-cover md:h-[32rem]" />
      <div className="wrap section space-y-14 md:space-y-20">
        {t.aboutBody.map(([title, text]) => (
          <section key={title} className="grid gap-4 md:grid-cols-[1fr_2fr] md:gap-16">
            <h2 className="text-2xl">{title}</h2>
            <p className="max-w-2xl text-lg">{text}</p>
          </section>
        ))}
      </div>
      <section className="wrap pb-20 md:pb-32">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {db.products.filter((p) => !p.is_hidden && [3, 15, 22].includes(p.id)).map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
        <Link href="/products" className="btn mt-14">{t.viewAll}</Link>
      </section>
    </>
  );
}
