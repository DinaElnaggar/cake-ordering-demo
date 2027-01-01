"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import { money } from "@/lib/dict";

export default function OrdersPage() {
  const { lang, t, db } = useApp();
  const me = useUser("/orders");
  if (!me) return null;
  const orders = db.orders.filter((o) => o.user_id === me.id).reverse();

  return (
    <div className="wrap py-12 md:py-20">
      <h1 className="h-page mb-12">{t.myOrders}</h1>
      {!orders.length && <><p className="muted mb-8 text-lg">{t.noOrders}</p><Link href="/wholesale" className="btn">{t.openCatalog}</Link></>}
      <ul className={orders.length ? "line border-t" : ""}>
        {orders.map((o) => (
          <li key={o.id} className="line border-b">
            <Link href={`/orders/view?id=${o.id}`} className="grid grid-cols-2 gap-x-6 gap-y-1 py-7 hover:text-brand md:grid-cols-4">
              <b className="text-lg font-semibold">{t.order} {o.number}</b>
              <span className="max-md:text-end">{new Date(o.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</span>
              <span>{t.st[o.status]}</span>
              <span className="text-end font-semibold tabular-nums">{money(o.total, lang)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
