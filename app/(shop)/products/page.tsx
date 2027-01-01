"use client";
import { useSearchParams } from "next/navigation";
import CatalogFilter from "@/components/CatalogFilter";
import ProductCard from "@/components/ProductCard";
import { useApp } from "@/components/Providers";
import { tr } from "@/lib/dict";

export default function ProductsPage() {
  const { lang, t, db } = useApp();
  const cat = useSearchParams().get("cat");
  const category = db.categories.find((c) => String(c.id) === cat);
  return (
    <div className="wrap py-16 md:py-24">
      <h1 className="h-page">{category ? tr(category, "name", lang) : t.products}</h1>
      <p className="muted mt-4 mb-10 text-lg">{category ? tr(category, "text", lang) : t.productsText}</p>
      <CatalogFilter>
        {(products) => (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </CatalogFilter>
    </div>
  );
}
