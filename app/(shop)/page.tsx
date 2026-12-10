import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import { money, tr } from "@/lib/dict";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { cat } = await searchParams;
  const { lang, t } = await getT();
  const supabase = await createClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("*").order("sort"),
    supabase.from("products").select("*, product_sizes(price)").eq("is_hidden", false).order("id"),
  ]);
  const shown = (products ?? []).filter((p) => !cat || String(p.category_id) === cat);

  return (
    <>
      <section className="mb-10 overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand-dark px-8 py-12 text-white">
        <h1 className="text-3xl font-bold md:text-4xl">{t.tagline}</h1>
        <p className="mt-3 max-w-xl text-white/85">{t.heroText}</p>
      </section>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/" className={!cat ? "btn btn-sm" : "btn-outline btn-sm"}>{t.all}</Link>
        {categories?.map((c) => (
          <Link key={c.id} href={`/?cat=${c.id}`} className={cat === String(c.id) ? "btn btn-sm" : "btn-outline btn-sm"}>
            {tr(c, "name", lang)}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const from = Math.min(...p.product_sizes.map((s: { price: number }) => Number(s.price)));
          return (
            <Link key={p.id} href={`/products/${p.id}`} className="card group overflow-hidden p-0 transition hover:shadow-md">
              <div className="aspect-[4/3] overflow-hidden bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_url ?? ""} alt={tr(p, "name", lang)} className="h-full w-full object-cover transition group-hover:scale-105" />
              </div>
              <div className="p-4">
                <h2 className="font-bold">{tr(p, "name", lang)}</h2>
                <p className="mt-1 text-sm text-stone-500">
                  {p.is_available ? <>{t.from} {money(from, lang)}</> : <span className="text-red-700">{t.unavailable}</span>}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
