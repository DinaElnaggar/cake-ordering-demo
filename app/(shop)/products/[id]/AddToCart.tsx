"use client";
import { useState } from "react";
import { useApp } from "@/components/Providers";
import { money, tr } from "@/lib/dict";

type Size = { id: number; label_en: string; label_ar: string; price: number };
type Product = { id: number; name_en: string; name_ar: string; image_url: string | null };

export default function AddToCart({ product, sizes }: { product: Product; sizes: Size[] }) {
  const { lang, t, cart, setCart } = useApp();
  const [sizeId, setSizeId] = useState(sizes[0]?.id);
  const [text, setText] = useState("");
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const size = sizes.find((s) => s.id === sizeId)!;

  function add() {
    const key = `${size.id}|${text.trim()}`;
    const existing = cart.find((i) => i.key === key);
    setCart(
      existing
        ? cart.map((i) => (i.key === key ? { ...i, qty: Math.min(20, i.qty + qty) } : i))
        : [...cart, {
            key, size_id: size.id, product_id: product.id, qty, cake_text: text.trim(),
            name_en: product.name_en, name_ar: product.name_ar, size_en: size.label_en, size_ar: size.label_ar,
            price: Number(size.price), image_url: product.image_url,
          }],
    );
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }

  return (
    <div className="mt-6 space-y-5">
      <div>
        <span className="label">{t.size}</span>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <button key={s.id} type="button" onClick={() => setSizeId(s.id)}
              className={`rounded-lg border px-3 py-2 text-start ${s.id === sizeId ? "border-brand bg-brand/10" : "border-stone-300 bg-white"}`}>
              <div className="font-semibold">{tr(s, "label", lang)}</div>
              <div className="text-sm text-stone-600">{money(s.price, lang)}</div>
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="cake-text">{t.cakeText}</label>
        <input id="cake-text" className="input" maxLength={60} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="mt-1 text-xs text-stone-500">{t.cakeTextHint}</p>
      </div>
      <div className="flex items-end gap-4">
        <div>
          <label className="label" htmlFor="qty">{t.qty}</label>
          <input id="qty" type="number" min={1} max={20} className="input w-24" value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
        </div>
        <div className="pb-2 text-2xl font-bold text-brand">{money(Number(size.price) * qty, lang)}</div>
      </div>
      <button className="btn w-full py-3" onClick={add}>{done ? `✓ ${t.added}` : t.addToCart}</button>
    </div>
  );
}
