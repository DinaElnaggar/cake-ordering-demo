"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { money, tr } from "@/lib/dict";

export default function CartPage() {
  const { lang, t, cart, setCart } = useApp();
  const total = cart.reduce((n, i) => n + i.price * i.qty, 0);
  const setQty = (key: string, qty: number) =>
    setCart(cart.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(20, qty || 1)) } : i)));

  if (!cart.length)
    return (
      <div className="card text-center">
        <p className="mb-4">{t.cartEmpty}</p>
        <Link href="/" className="btn">{t.shopNow}</Link>
      </div>
    );

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">{t.cart}</h1>
        {cart.map((i) => (
          <div key={i.key} className="card flex items-center gap-4 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.image_url ?? ""} alt="" className="h-20 w-20 rounded-lg object-cover" />
            <div className="flex-1">
              <div className="font-bold">{tr(i, "name", lang)}</div>
              <div className="text-sm text-stone-600">{tr(i, "size", lang)}</div>
              {i.cake_text && <div className="text-sm text-stone-600">✎ “{i.cake_text}”</div>}
            </div>
            <input type="number" min={1} max={20} aria-label={t.qty} className="input w-20" value={i.qty}
              onChange={(e) => setQty(i.key, Number(e.target.value))} />
            <div className="w-28 text-end font-semibold">{money(i.price * i.qty, lang)}</div>
            <button className="text-sm text-red-700 cursor-pointer" onClick={() => setCart(cart.filter((x) => x.key !== i.key))}>{t.remove}</button>
          </div>
        ))}
      </div>
      <aside className="card h-fit space-y-4">
        <div className="flex justify-between text-lg font-bold"><span>{t.total}</span><span>{money(total, lang)}</span></div>
        <Link href="/checkout" className="btn w-full">{t.checkout}</Link>
      </aside>
    </div>
  );
}
