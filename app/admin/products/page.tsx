"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { useAdmin } from "@/lib/guard";
import { money } from "@/lib/dict";
import ProductToggles from "./ProductToggles";

export default function AdminProducts() {
  const { db } = useApp();
  if (!useAdmin(true)) return null;
  return (
    <div className="space-y-8">
      <div className="flex items-center">
        <h1 className="text-3xl md:text-4xl">Products</h1>
        <Link href="/admin/products/edit" className="btn ms-auto">New product</Link>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-tint"><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Carton price</th><th className="th">Stock</th><th className="th">Visibility</th><th className="th"></th></tr></thead>
          <tbody>
            {db.products.map((p) => {
              const prices = p.sizes.map((s) => s.price);
              return (
                <tr key={p.id} className={p.is_hidden ? "opacity-50" : ""}>
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url ?? ""} alt="" className="h-14 w-14 object-cover" />
                      <div><b>{p.name_en}</b><div className="text-muted">{p.name_ar}</div></div>
                    </div>
                  </td>
                  <td className="td">{db.categories.find((c) => c.id === p.category_id)?.name_en ?? "—"}</td>
                  <td className="td">{!prices.length ? "No price" : prices.length > 1 ? `From ${money(Math.min(...prices), "en")}` : money(prices[0], "en")}</td>
                  <td className="td">{p.stock > 0 ? <b>{p.stock}</b> : <span className="font-semibold text-brand">Sold out</span>}</td>
                  <td className="td"><ProductToggles id={p.id} hidden={p.is_hidden} /></td>
                  <td className="td text-end"><Link href={`/admin/products/edit?id=${p.id}`} className="font-semibold text-brand hover:underline">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
