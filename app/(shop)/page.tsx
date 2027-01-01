"use client";
import Link from "next/link";
import Hero from "@/components/Hero";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/components/Providers";
import { photo } from "@/lib/db";
import { tr } from "@/lib/dict";

const FEATURED = [1, 5, 11, 14, 8, 20];

export default function Home() {
  const { lang, t, db } = useApp();
  const visible = db.products.filter((p) => !p.is_hidden);
  const featured = visible.filter((p) => FEATURED.includes(p.id));

  return (
    <>
      <Hero />

      <section className="wrap section">
        <h2 className="h-section max-w-2xl">{t.linesTitle}</h2>
        <ul className="mt-14 grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
          {db.categories.map((c) => (
            <li key={c.id}>
              <Link href={`/products?cat=${c.id}`} className="group tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={visible.findLast((p) => p.category_id === c.id)?.image_url} alt="" loading="lazy" className="tint aspect-square w-full object-cover" />
                <div className="tile-body">
                  <h3 className="text-lg md:text-xl">{tr(c, "name", lang)}</h3>
                  <p className="muted mt-1 mb-4">{tr(c, "text", lang)}</p>
                  <span className="mt-auto text-brand underline underline-offset-4 group-hover:text-brand-dark">{t.learnMore}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="tint">
        <div className="grid lg:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo("1609143739217-01b60dad1c67", 1400)} alt="" loading="lazy" className="h-80 w-full object-cover lg:h-full" />
          <div className="section px-5 md:px-10 lg:px-16">
            <h2 className="h-section">{t.howTitle}</h2>
            <ol className="mt-12 max-w-xl space-y-9">
              {t.how.map(([title, text]) => (
                <li key={title}>
                  <h3 className="text-xl">{title}</h3>
                  <p className="muted mt-2">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="flex flex-wrap items-baseline justify-between gap-5">
          <h2 className="h-section">{t.featured}</h2>
          <Link href="/products" className="link">{t.viewAll}</Link>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>

      <section className="wrap pb-20 md:pb-32">
        <p className="max-w-4xl text-2xl leading-relaxed md:text-3xl md:leading-relaxed">{t.aboutShort}</p>
        <Link href="/about" className="link mt-7 inline-block">{t.aboutMore}</Link>
      </section>

      <section className="on-brand bg-brand text-white">
        <div className="wrap section flex flex-wrap items-end justify-between gap-10">
          <div className="max-w-2xl">
            <h2 className="h-section">{t.joinTitle}</h2>
            <p className="mt-5 text-lg">{t.joinText}</p>
          </div>
          <Link href="/register" className="btn-light">{t.requestAccount}</Link>
        </div>
      </section>
    </>
  );
}
