import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { money } from "@/lib/dict";
import ProductToggles from "./ProductToggles";

export default async function AdminProducts() {
  const { supabase } = await requireAdmin(true);
  const { data: products } = await supabase.from("products").select("*, categories(name_en), product_sizes(price)").order("id");
  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/admin/products/new" className="btn ms-auto">+ New product</Link>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th">Visibility</th><th className="th"></th></tr></thead>
          <tbody>
            {products?.map((p) => {
              const prices = p.product_sizes.map((s: { price: number }) => Number(s.price));
              return (
                <tr key={p.id} className={p.is_hidden ? "opacity-50" : ""}>
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url ?? ""} alt="" className="h-12 w-12 rounded object-cover" />
                      <div><b>{p.name_en}</b><div className="text-stone-500">{p.name_ar}</div></div>
                    </div>
                  </td>
                  <td className="td">{p.categories?.name_en ?? "—"}</td>
                  <td className="td">{prices.length ? `${money(Math.min(...prices), "en")} – ${money(Math.max(...prices), "en")}` : "No sizes"}</td>
                  <td className="td">{p.stock > 0 ? <b>{p.stock}</b> : <span className="badge bg-red-100 text-red-800">Sold out</span>}</td>
                  <td className="td"><ProductToggles id={p.id} hidden={p.is_hidden} /></td>
                  <td className="td text-end"><Link href={`/admin/products/${p.id}`} className="font-semibold text-brand">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
