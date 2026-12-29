"use client";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import ProductForm from "./ProductForm";

// No ?id= means a new product.
export default function EditProduct() {
  const id = useSearchParams().get("id");
  const { db } = useApp();
  if (!useAdmin(true)) return null;
  const product = id ? db.products.find((p) => p.id === Number(id)) : null;
  if (product === undefined) notFound();
  return <ProductForm key={id} categories={db.categories} product={product} />;
}
