import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import { tr } from "@/lib/dict";
import AddToCart from "./AddToCart";

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;
  const { lang, t } = await getT();
  const supabase = await createClient();
  const { data: p } = await supabase.from("products").select("*, product_sizes(*)").eq("id", Number(id) || 0).single();
  if (!p) notFound();
  const sizes = [...p.product_sizes].sort((a, b) => a.sort - b.sort);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image_url ?? ""} alt={tr(p, "name", lang)} className="aspect-square w-full rounded-2xl object-cover" />
      <div>
        <h1 className="text-3xl font-bold">{tr(p, "name", lang)}</h1>
        <p className="mt-3 text-stone-600">{tr(p, "desc", lang)}</p>
        {p.is_available ? (
          <AddToCart product={p} sizes={sizes} />
        ) : (
          <p className="mt-6 rounded-lg bg-red-50 p-4 font-semibold text-red-700">{t.unavailable}</p>
        )}
      </div>
    </div>
  );
}
