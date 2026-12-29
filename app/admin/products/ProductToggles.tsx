"use client";
import { mutate } from "@/lib/store";

export default function ProductToggles({ id, hidden }: { id: number; hidden: boolean }) {
  const toggle = () => mutate((db) => { db.products.find((p) => p.id === id)!.is_hidden = !hidden; });
  return (
    <button className="btn-outline btn-sm" onClick={toggle}>{hidden ? "Show" : "Hide"}</button>
  );
}
