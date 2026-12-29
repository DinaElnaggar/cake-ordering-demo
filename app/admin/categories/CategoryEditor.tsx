"use client";
import { useState } from "react";
import { useApp } from "@/components/Providers";
import { nextId, type Db } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";

export default function CategoryEditor() {
  const { db } = useApp();
  const [rows, setRows] = useState(db.categories);
  const [add, setAdd] = useState({ name_en: "", name_ar: "" });
  const [error, setError] = useState("");

  const save = (change: (db: Db) => void) => {
    try {
      mutate(change);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <div className="card space-y-3">
      {rows.map((c, i) => (
        <div key={c.id} className="flex flex-wrap items-center gap-2">
          <input className="input w-48 flex-1" value={c.name_en} aria-label="Name (English)" onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, name_en: e.target.value } : r)))} />
          <input className="input w-48 flex-1" dir="rtl" value={c.name_ar} aria-label="Name (Arabic)" onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, name_ar: e.target.value } : r)))} />
          <span className="w-20 text-xs text-stone-500">{db.products.filter((p) => p.category_id === c.id).length} products</span>
          <button className="btn-outline btn-sm" onClick={() => save((d) => { d.categories = d.categories.map((x) => (x.id === c.id ? c : x)); })}>Save</button>
          <button className="cursor-pointer text-sm text-red-700" onClick={() => {
            if (confirm(`Delete "${c.name_en}"? Its products stay but lose their category.`)) save((d) => {
              d.categories = d.categories.filter((x) => x.id !== c.id);
              d.products.forEach((p) => { if (p.category_id === c.id) p.category_id = null; });
            });
          }}>Delete</button>
        </div>
      ))}
      <form className="flex flex-wrap gap-2 border-t pt-3" onSubmit={(e) => {
        e.preventDefault();
        save((d) => d.categories.push({ ...add, id: nextId(d), sort: d.categories.length + 1 }));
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
