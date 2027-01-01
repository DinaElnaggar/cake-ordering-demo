"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "./Providers";
import { photo } from "@/lib/db";
import { tr } from "@/lib/dict";

// [category id, photo]
const SLIDES: [number, string][] = [
  [4, "1782149461714-0b033e08c15f"],
  [1, "1772469425825-b1b5309760d4"],
  [3, "1613919113640-25732ec5e61f"],
  [2, "1775582662806-2972d4878175"],
  [7, "1674069686288-071c6e4ef838"],
];

const Icon = ({ d, flip }: { d: string; flip?: boolean }) => (
  <svg viewBox="0 0 24 24" className={`h-6 w-6 ${flip ? "rtl:-scale-x-100" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

export default function Hero() {
  const { t, db, lang } = useApp();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const slides = SLIDES.flatMap(([id, img]) => {
    const category = db.categories.find((c) => c.id === id); // the dashboard can delete a category
    return category ? [{ category, img }] : [];
  });
  const n = slides.length;
  useEffect(() => {
    if (!playing || n < 2) return;
    const timer = setTimeout(() => setAt((at + 1) % n), 5000);
    return () => clearTimeout(timer);
  }, [playing, at, n]);
  const now = slides[at % n];

  return (
    <section className="on-brand grid bg-brand text-white lg:min-h-[min(46rem,calc(100svh-8rem))] lg:grid-cols-2">
      <div className="flex flex-col justify-center px-5 py-16 md:px-10 lg:py-20 xl:ps-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] xl:pe-16">
        <h1 className="text-4xl sm:text-5xl xl:text-6xl">{t.heroTitle}</h1>
        <p className="mt-7 max-w-lg text-lg">{t.heroText}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/wholesale" className="btn-light">{t.orderWholesale}</Link>
          <Link href="/products" className="btn-ghost">{t.browse}</Link>
        </div>
      </div>
      {now && (
        <div className="relative min-h-96 overflow-hidden">
          <div dir="ltr" className="hero-track absolute inset-0 flex" style={{ transform: `translateX(-${(at % n) * 100}%)` }}>
            {slides.map(({ category, img }) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={category.id} src={photo(img, 1400)} alt={tr(category, "name", lang)} className="h-full w-full shrink-0 object-cover" />
            ))}
          </div>
          <div className="absolute bottom-0 end-0 flex items-center bg-brand">
            <Link href={`/products?cat=${now.category.id}`} className="px-5 py-3 font-medium underline underline-offset-4">{tr(now.category, "name", lang)}</Link>
            <button className="cursor-pointer p-3 hover:bg-brand-dark" aria-label={t.prev} onClick={() => setAt((at + n - 1) % n)}><Icon flip d="M15 5l-7 7 7 7" /></button>
            <button className="cursor-pointer p-3 hover:bg-brand-dark" aria-label={playing ? t.pause : t.play} onClick={() => setPlaying(!playing)}><Icon d={playing ? "M9 5v14M15 5v14" : "M8 5l11 7-11 7z"} /></button>
            <button className="cursor-pointer p-3 hover:bg-brand-dark" aria-label={t.next} onClick={() => setAt((at + 1) % n)}><Icon flip d="M9 5l7 7-7 7" /></button>
          </div>
        </div>
      )}
    </section>
  );
}
