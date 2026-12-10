"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Cat = { id: number; name_en: string; name_ar: string; sort: number; products: { count: number }[] };

export default function CategoryEditor({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const supabase = createClient();
  const [rows, setRows] = useState(categories);
  const [add, setAdd] = useState({ name_en: "", name_ar: "" });
  const [error, setError] = useState("");

  const done = (e: { error: { message: string } | null }) => (e.error ? setError(e.error.message) : router.refresh());

  return (
    <div className="card space-y-3">
      {rows.map((c, i) => (
        <div key={c.id} className="flex flex-wrap items-center gap-2">
          <input className="input w-48 flex-1" value={c.name_en} aria-label="Name (English)" onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, name_en: e.target.value } : r)))} />
          <input className="input w-48 flex-1" dir="rtl" value={c.name_ar} aria-label="Name (Arabic)" onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, name_ar: e.target.value } : r)))} />
          <span className="w-20 text-xs text-stone-500">{c.products[0]?.count ?? 0} products</span>
          <button className="btn-outline btn-sm" onClick={async () => done(await supabase.from("categories").update({ name_en: c.name_en, name_ar: c.name_ar }).eq("id", c.id))}>Save</button>
          <button className="cursor-pointer text-sm text-red-700" onClick={async () => {
            if (confirm(`Delete "${c.name_en}"? Its products stay but lose their category.`)) done(await supabase.from("categories").delete().eq("id", c.id));
          }}>Delete</button>
        </div>
      ))}
      <form className="flex flex-wrap gap-2 border-t pt-3" onSubmit={async (e) => {
        e.preventDefault();
        done(await supabase.from("categories").insert({ ...add, sort: rows.length + 1 }));
        setAdd({ name_en: "", name_ar: "" });
      }}>
        <input className="input flex-1" required placeholder="New category (English)" value={add.name_en} onChange={(e) => setAdd({ ...add, name_en: e.target.value })} />
        <input className="input flex-1" required dir="rtl" placeholder="اسم القسم" value={add.name_ar} onChange={(e) => setAdd({ ...add, name_ar: e.target.value })} />
        <button className="btn">Add</button>
      </form>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
