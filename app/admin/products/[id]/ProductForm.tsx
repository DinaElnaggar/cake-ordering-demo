"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Size = { id?: number; label_en: string; label_ar: string; price: number | string; units: number; sort?: number };
type Product = {
  id: number; category_id: number | null; name_en: string; name_ar: string; desc_en: string | null; desc_ar: string | null;
  image_url: string | null; stock: number; product_sizes: Size[];
};

export default function ProductForm({ categories, product }: { categories: { id: number; name_en: string }[]; product: Product | null }) {
  const router = useRouter();
  const supabase = createClient();
  const [f, setF] = useState({
    name_en: product?.name_en ?? "", name_ar: product?.name_ar ?? "", desc_en: product?.desc_en ?? "", desc_ar: product?.desc_ar ?? "",
    category_id: (product?.category_id ?? categories[0]?.id ?? null) as number | null, image_url: product?.image_url ?? "",
    stock: product?.stock ?? 10,
  });
  const [sizes, setSizes] = useState<Size[]>(
    product ? [...product.product_sizes].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)) : [{ label_en: "Standard", label_ar: "عادي", price: 500, units: 1 }],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const { error } = await supabase.storage.from("products").upload(path, file);
    setBusy(false);
    if (error) return setError(error.message);
    setF({ ...f, image_url: supabase.storage.from("products").getPublicUrl(path).data.publicUrl });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!sizes.length) return setError("Add at least one size.");
    if (!Number.isInteger(f.stock) || f.stock < 0) return setError("Stock must be a whole number, 0 or more.");
    if (sizes.some((s) => !(Number(s.price) >= 0) || !s.label_en.trim())) return setError("Every option needs a name and a valid price.");
    if (sizes.some((s) => !Number.isInteger(s.units) || s.units < 1 || s.units > 500)) return setError("Pieces must be a whole number from 1 to 500.");
    setBusy(true);
    setError("");
    const { data: saved, error } = product
      ? await supabase.from("products").update(f).eq("id", product.id).select().single()
      : await supabase.from("products").insert(f).select().single();
    if (error) { setBusy(false); return setError(error.message); }

    // Update kept sizes in place (carts reference size ids), insert new ones, delete removed ones.
    const keep = sizes.filter((s) => s.id).map((s) => s.id!);
    const removed = (product?.product_sizes ?? []).filter((s) => !keep.includes(s.id!)).map((s) => s.id!);
    const rows = sizes.map((s, i) => ({ ...s, price: Number(s.price), sort: i, product_id: saved.id }));
    const results = await Promise.all([
      removed.length ? supabase.from("product_sizes").delete().in("id", removed) : null,
      ...rows.filter((r) => r.id).map(({ id, ...r }) => supabase.from("product_sizes").update(r).eq("id", id!)),
      rows.some((r) => !r.id) ? supabase.from("product_sizes").insert(rows.filter((r) => !r.id)) : null,
    ]);
    const failed = results.find((r) => r?.error);
    setBusy(false);
    if (failed?.error) return setError(failed.error.message);
    router.push("/admin/products");
    router.refresh();
  }

  async function remove() {
    if (!product || !confirm(`Delete "${product.name_en}"? Past orders keep their item names.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return setError(error.message);
    router.push("/admin/products");
    router.refresh();
  }

  const text = (k: keyof typeof f, label: string, rtl = false, area = false) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      {area ? (
        <textarea id={k} className="input" rows={3} dir={rtl ? "rtl" : "ltr"} value={String(f[k] ?? "")} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      ) : (
        <input id={k} className="input" required={k.startsWith("name")} dir={rtl ? "rtl" : "ltr"} value={String(f[k] ?? "")} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      )}
    </div>
  );

  return (
    <form onSubmit={save} className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">{product ? `Edit: ${product.name_en}` : "New product"}</h1>
      <div className="card grid gap-4 sm:grid-cols-2">
        {text("name_en", "Name (English)")}
        {text("name_ar", "Name (Arabic)", true)}
        {text("desc_en", "Description (English)", false, true)}
        {text("desc_ar", "Description (Arabic)", true, true)}
        <div>
          <label className="label" htmlFor="cat">Category</label>
          <select id="cat" className="input" value={f.category_id ?? ""} onChange={(e) => setF({ ...f, category_id: Number(e.target.value) || null })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="stock">Stock (pieces available)</label>
          <input id="stock" type="number" min={0} step={1} className="input" required value={f.stock}
            onChange={(e) => setF({ ...f, stock: e.target.value === "" ? 0 : Math.floor(Number(e.target.value)) })} />
          <p className="mt-1 text-xs text-stone-500">Counted in single pieces: a Box of 12 uses 12. Goes down with each order, back up if an order is cancelled. At 0 it shows as unavailable.</p>
        </div>
        <div>
          <label className="label" htmlFor="photo">Photo</label>
          <input id="photo" type="file" accept="image/*" className="text-sm" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {f.image_url && <img src={f.image_url} alt="" className="mt-2 h-24 w-24 rounded object-cover" />}
        </div>
      </div>
      <div className="card space-y-3">
        <h2 className="font-bold">Options & prices (EGP)</h2>
        <p className="text-sm text-stone-500">A size (Small, Large) or a pack (Single piece, Box of 12). <b>Pieces</b> = how many come in that option.</p>
        <div className="grid grid-cols-[1fr_1fr_80px_110px_auto] gap-2 text-xs font-semibold text-stone-500">
          <span>Name (English)</span><span>Name (Arabic)</span><span>Pieces</span><span>Price</span><span />
        </div>
        {sizes.map((s, i) => (
          <div key={s.id ?? `new-${i}`} className="grid grid-cols-[1fr_1fr_80px_110px_auto] gap-2">
            <input className="input" placeholder="e.g. Box of 12" value={s.label_en} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_en: e.target.value } : x)))} />
            <input className="input" dir="rtl" placeholder="مثال: علبة 12 قطعة" value={s.label_ar} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_ar: e.target.value } : x)))} />
            <input className="input" type="number" min={1} max={500} step={1} aria-label="Pieces" value={s.units}
              onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, units: Math.floor(Number(e.target.value)) || 1 } : x)))} />
            <input className="input" type="number" min={0} step="0.01" aria-label="Price" value={s.price} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
            <button type="button" className="cursor-pointer px-2 text-red-700" aria-label="Remove option" onClick={() => setSizes(sizes.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-outline btn-sm" onClick={() => setSizes([...sizes, { label_en: "", label_ar: "", price: 0, units: 1 }])}>+ Add option</button>
      </div>
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        {product && <button type="button" className="ms-auto cursor-pointer text-red-700" onClick={remove}>Delete product</button>}
      </div>
    </form>
  );
}
