"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { nextId, type Category, type Product } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";

type SizeRow = { id?: number; label_en: string; label_ar: string; price: number | string; units: number };

// Photos are kept in the browser's small storage, so shrink them first.
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white"; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export default function ProductForm({ categories, product }: { categories: Category[]; product: Product | null }) {
  const router = useRouter();
  const [f, setF] = useState({
    name_en: product?.name_en ?? "", name_ar: product?.name_ar ?? "", desc_en: product?.desc_en ?? "", desc_ar: product?.desc_ar ?? "",
    category_id: (product?.category_id ?? categories[0]?.id ?? null) as number | null, image_url: product?.image_url ?? "",
    stock: product?.stock ?? 10,
  });
  const [sizes, setSizes] = useState<SizeRow[]>(
    product?.sizes ?? [{ label_en: "12 packs per carton", label_ar: "12 عبوة في الكرتونة", price: 500, units: 1 }],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const image_url = await shrink(file);
      setF((f) => ({ ...f, image_url }));
    } catch {
      setError("This photo could not be read. Try a JPG or PNG.");
    }
    setBusy(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!sizes.length) return setError("Add at least one size.");
    if (!Number.isInteger(f.stock) || f.stock < 0) return setError("Stock must be a whole number, 0 or more.");
    if (sizes.some((s) => !(Number(s.price) >= 0) || !s.label_en.trim())) return setError("Every option needs a name and a valid price.");
    if (sizes.some((s) => !Number.isInteger(s.units) || s.units < 1 || s.units > 500)) return setError("Cartons must be a whole number from 1 to 500.");
    try {
      mutate((db) => {
        // Kept options keep their id, because carts refer to it.
        const saved = { ...f, sizes: sizes.map((s) => ({ ...s, id: s.id ?? nextId(db), price: Number(s.price) })) };
        const existing = db.products.find((p) => p.id === product?.id);
        if (existing) Object.assign(existing, saved);
        else db.products.push({ ...saved, id: nextId(db), is_hidden: false });
      });
      router.push("/admin/products");
    } catch (e) {
      setError(errorText(e));
    }
  }

  function remove() {
    if (!product || !confirm(`Delete "${product.name_en}"? Past orders keep their item names.`)) return;
    router.push("/admin/products");
    mutate((db) => { db.products = db.products.filter((p) => p.id !== product.id); });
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
    <form onSubmit={save} className="max-w-3xl space-y-8">
      <h1 className="text-3xl md:text-4xl">{product ? `Edit: ${product.name_en}` : "New product"}</h1>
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
          <label className="label" htmlFor="stock">Stock (cartons available)</label>
          <input id="stock" type="number" min={0} step={1} className="input" required value={f.stock}
            onChange={(e) => setF({ ...f, stock: e.target.value === "" ? 0 : Math.floor(Number(e.target.value)) })} />
          <p className="mt-1 text-sm text-muted">Goes down with each order, back up if an order is cancelled. At 0 it shows as unavailable.</p>
        </div>
        <div>
          <label className="label" htmlFor="photo">Photo</label>
          <input id="photo" type="file" accept="image/*" className="text-sm" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {f.image_url && <img src={f.image_url} alt="" className="mt-2 h-24 w-24 object-cover" />}
        </div>
      </div>
      <div className="card space-y-3">
        <h2 className="text-xl">Packaging and price (EGP)</h2>
        <p className="text-sm text-muted">Describe what is in the carton. <b>Cartons</b> is how much stock one unit uses: 1, or more for a pallet.</p>
        <div className="overflow-x-auto p-1">
          <div className="min-w-[40rem] space-y-3">
            <div className="grid grid-cols-[1fr_1fr_80px_110px_auto] gap-2 text-sm font-semibold text-muted">
              <span>Name (English)</span><span>Name (Arabic)</span><span>Cartons</span><span>Price</span><span />
            </div>
            {sizes.map((s, i) => (
              <div key={s.id ?? `new-${i}`} className="grid grid-cols-[1fr_1fr_80px_110px_auto] gap-2">
                <input className="input" placeholder="12 packs of 6 per carton" value={s.label_en} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_en: e.target.value } : x)))} />
                <input className="input" dir="rtl" placeholder="12 عبوة في الكرتونة" value={s.label_ar} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label_ar: e.target.value } : x)))} />
                <input className="input" type="number" min={1} max={500} step={1} aria-label="Cartons" value={s.units}
                  onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, units: Math.floor(Number(e.target.value)) || 1 } : x)))} />
                <input className="input" type="number" min={0} step="0.01" aria-label="Price" value={s.price} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                <button type="button" className="link px-2" onClick={() => setSizes(sizes.filter((_, j) => j !== i))}>Remove</button>
              </div>
            ))}
          </div>
        </div>
        <button type="button" className="btn-outline btn-sm" onClick={() => setSizes([...sizes, { label_en: "", label_ar: "", price: 0, units: 1 }])}>Add option</button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        {product && <button type="button" className="link ms-auto" onClick={remove}>Delete product</button>}
      </div>
    </form>
  );
}
