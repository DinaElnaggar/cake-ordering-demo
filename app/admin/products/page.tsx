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
    <div className="space-y-4">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link href="/admin/products/edit" className="btn ms-auto">+ New product</Link>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50"><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th">Visibility</th><th className="th"></th></tr></thead>
          <tbody>
            {db.products.map((p) => {
              const prices = p.sizes.map((s) => s.price);
              return (
                <tr key={p.id} className={p.is_hidden ? "opacity-50" : ""}>
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url ?? ""} alt="" className="h-12 w-12 rounded object-cover" />
                      <div><b>{p.name_en}</b><div className="text-stone-500">{p.name_ar}</div></div>
                    </div>
                  </td>
                  <td className="td">{db.categories.find((c) => c.id === p.category_id)?.name_en ?? "—"}</td>
                  <td className="td">{prices.length ? `${money(Math.min(...prices), "en")} – ${money(Math.max(...prices), "en")}` : "No sizes"}</td>
                  <td className="td">{p.stock > 0 ? <b>{p.stock}</b> : <span className="badge bg-red-100 text-red-800">Sold out</span>}</td>
                  <td className="td"><ProductToggles id={p.id} hidden={p.is_hidden} /></td>
                  <td className="td text-end"><Link href={`/admin/products/edit?id=${p.id}`} className="font-semibold text-brand">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
