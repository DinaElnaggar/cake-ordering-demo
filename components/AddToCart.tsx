"use client";
import { useState } from "react";
import { useApp } from "@/components/Providers";
import { MAX_CARTONS, type Product } from "@/lib/db";
import { money, tr } from "@/lib/dict";

// Price, packaging and add button. Used by the wholesale catalog and the product page.
export default function AddToCart({ product }: { product: Product }) {
  const { lang, t, cart, setCart } = useApp();
  const [sizeId, setSizeId] = useState(product.sizes[0]?.id);
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0];
  if (!size) return null;
  // The cart may already hold some of this product; placeOrder has the final say at checkout.
  const inCart = cart.filter((i) => i.product_id === product.id).reduce((n, i) => n + i.qty * i.units, 0);
  const left = Math.floor((product.stock - inCart) / size.units);
  const held = cart.find((i) => i.size_id === size.id)?.qty ?? 0;
  const maxQty = Math.max(0, Math.min(MAX_CARTONS - held, left));
  const fieldId = `qty-${product.id}`;

  function add(e: React.FormEvent) {
    e.preventDefault();
    setCart(
      held
        ? cart.map((i) => (i.size_id === size.id ? { ...i, qty: i.qty + qty } : i))
        : [...cart, {
            size_id: size.id, product_id: product.id, qty,
            name_en: product.name_en, name_ar: product.name_ar, size_en: size.label_en, size_ar: size.label_ar,
            price: Number(size.price), units: size.units, image_url: product.image_url,
          }],
    );
    setQty(1);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }

  return (
    <form onSubmit={add} className="flex flex-wrap items-end gap-x-5 gap-y-4">
      {product.sizes.length > 1 && (
        <div className="w-full">
          <label className="label" htmlFor={`size-${product.id}`}>{t.size}</label>
          <select id={`size-${product.id}`} className="input" value={size.id} onChange={(e) => { setSizeId(Number(e.target.value)); setQty(1); }}>
            {product.sizes.map((s) => <option key={s.id} value={s.id}>{tr(s, "label", lang)}</option>)}
          </select>
        </div>
      )}
      <p className="min-w-32 flex-1">
        <b className="text-xl font-semibold tabular-nums">{money(size.price, lang)}</b>
        <span className="muted block">{t.perCarton}</span>
        {maxQty > 0 && left <= 5 && <span className="block font-medium">{t.onlyLeft.replace("%n", left.toLocaleString(lang === "ar" ? "ar-EG" : "en-US"))}</span>}
      </p>
      {maxQty > 0 && (
        <div>
          <label className="muted block text-sm" htmlFor={fieldId}>{t.qty}</label>
          <input id={fieldId} type="number" inputMode="numeric" required min={1} max={maxQty} step={1} className="input w-24" value={qty || ""} onChange={(e) => setQty(Number(e.target.value))} />
        </div>
      )}
      <button className="btn min-w-36" disabled={maxQty < 1}><span role="status">{done ? t.added : maxQty < 1 ? t.unavailable : t.add}</span></button>
    </form>
  );
}
