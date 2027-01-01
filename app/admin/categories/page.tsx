"use client";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import CategoryEditor from "./CategoryEditor";

export default function AdminCategories() {
  const { db } = useApp();
  if (!useAdmin(true)) return null;
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-3xl md:text-4xl">Categories</h1>
      {/* The editor copies the rows into its own state, so start over when one is added or deleted. */}
      <CategoryEditor key={db.categories.map((c) => c.id).join()} />
    </div>
  );
}
