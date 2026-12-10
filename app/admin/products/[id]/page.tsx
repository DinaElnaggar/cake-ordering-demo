import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import ProductForm from "./ProductForm";

export default async function EditProduct({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin(true);
  const { data: categories } = await supabase.from("categories").select("id, name_en").order("sort");
  if (id === "new") return <ProductForm categories={categories ?? []} product={null} />;
  const { data: product } = await supabase.from("products").select("*, product_sizes(*)").eq("id", Number(id) || 0).single();
  if (!product) notFound();
  return <ProductForm categories={categories ?? []} product={product} />;
}
