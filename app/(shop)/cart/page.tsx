"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { MAX_CARTONS, MIN_ORDER } from "@/lib/db";
import { money, tr } from "@/lib/dict";

export default function CartPage() {
  const { lang, t, cart, setCart } = useApp();
  const total = cart.reduce((n, i) => n + i.price * i.qty, 0);
  const setQty = (id: number, qty: number) =>
    setCart(cart.map((i) => (i.size_id === id ? { ...i, qty: Math.max(1, Math.min(MAX_CARTONS, Math.floor(qty) || 1)) } : i)));

  if (!cart.length)
    return (
      <div className="wrap section">
        <h1 className="h-page">{t.cart}</h1>
        <p className="muted mt-5 mb-10 text-lg">{t.cartEmpty}</p>
        <Link href="/wholesale" className="btn">{t.openCatalog}</Link>
      </div>
    );

  return (
    <div className="wrap py-12 md:py-20">
      <h1 className="h-page mb-12">{t.cart}</h1>
      <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
        <ul className="line border-t">
          {cart.map((i) => (
            <li key={i.size_id} className="line flex flex-wrap items-center gap-x-6 gap-y-4 border-b py-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.image_url ?? ""} alt="" className="tint h-20 w-20 object-cover" />
              <div className="min-w-48 flex-1">
                <h2 className="text-lg">{tr(i, "name", lang)}</h2>
                <p className="muted">{tr(i, "size", lang)}</p>
              </div>
              <div className="flex w-full items-center gap-5 sm:w-auto">
                <input type="number" inputMode="numeric" min={1} max={MAX_CARTONS} aria-label={`${t.qty}: ${tr(i, "name", lang)}`} className="input w-24" value={i.qty} onChange={(e) => setQty(i.size_id, Number(e.target.value))} />
                <b className="min-w-28 flex-1 text-end font-semibold tabular-nums">{money(i.price * i.qty, lang)}</b>
                <button className="link" aria-label={`${t.remove}: ${tr(i, "name", lang)}`} onClick={() => setCart(cart.filter((x) => x.size_id !== i.size_id))}>{t.remove}</button>
              </div>
            </li>
          ))}
        </ul>
        <aside className="space-y-6">
          <p className="flex flex-wrap justify-between gap-3 text-2xl font-semibold"><span>{t.total}</span><span className="tabular-nums">{money(total, lang)}</span></p>
          {total < MIN_ORDER
            ? <p className="error">{t.minOrder.replace("%n", money(MIN_ORDER, lang)).replace("%m", money(MIN_ORDER - total, lang))}</p>
            : <Link href="/checkout" className="btn w-full">{t.checkout}</Link>}
          <Link href="/wholesale" className="link inline-block">{t.openCatalog}</Link>
        </aside>
      </div>
    </div>
  );
}
