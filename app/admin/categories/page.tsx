import { requireAdmin } from "@/lib/admin";
import CategoryEditor from "./CategoryEditor";

export default async function AdminCategories() {
  const { supabase } = await requireAdmin(true);
  const { data } = await supabase.from("categories").select("*, products(count)").order("sort");
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Categories</h1>
      <CategoryEditor categories={data ?? []} />
    </div>
  );
}
