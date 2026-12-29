"use client";
import Link from "next/link";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import { money } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";

export default function OrdersPage() {
  const { lang, t, db } = useApp();
  const me = useUser("/orders");
  if (!me) return null;
  const orders = db.orders.filter((o) => o.user_id === me.id).reverse();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.myOrders}</h1>
      {!orders.length && <p className="card">{t.noOrders}</p>}
      {orders.map((o) => (
        <Link key={o.id} href={`/orders/view?id=${o.id}`} className="card flex flex-wrap items-center gap-4 hover:shadow-md">
          <b>{t.order} #{o.number}</b>
          <span className="text-sm text-stone-500">{new Date(o.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</span>
          <StatusBadge s={o.status} t={t} />
          <PayBadge s={o.payment_status} t={t} />
          <span className="ms-auto font-bold">{money(o.total, lang)}</span>
        </Link>
      ))}
    </div>
  );
}
