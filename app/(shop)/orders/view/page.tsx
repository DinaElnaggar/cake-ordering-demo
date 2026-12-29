"use client";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import { money, STATUSES, tr } from "@/lib/dict";
import { PayBadge } from "@/components/Badges";

export default function OrderPage() {
  const params = useSearchParams();
  const id = params.get("id");
  const placed = params.get("placed");
  const { lang, t, db } = useApp();
  const me = useUser(`/orders/view?id=${id}`);
  if (!me) return null;
  const o = db.orders.find((x) => x.id === id && (x.user_id === me.id || me.role !== "customer"));
  if (!o) notFound();
  const steps = STATUSES.filter((s) => s !== "cancelled");
  const reached = STATUSES.indexOf(o.status); // "cancelled" is last, so the indexes match

  return (
    <div className="space-y-6">
      {placed && <div className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">✓ {t.orderPlaced}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t.order} #{o.number}</h1>
        <PayBadge s={o.payment_status} t={t} />
        {o.payment_method === "card" && o.payment_status !== "paid" && o.status !== "cancelled" && (
          <Link href={`/pay?id=${o.id}`} className="btn btn-sm">{t.payNow}</Link>
        )}
      </div>

      <div className="card">
        {o.status === "cancelled" ? (
          <p className="font-semibold text-stone-600">{t.st.cancelled}</p>
        ) : (
          <ol className="grid grid-cols-4 gap-2 text-center text-sm">
            {steps.map((s, i) => (
              <li key={s}>
                <div className={`mx-auto mb-2 h-3 rounded-full ${i <= reached ? "bg-brand" : "bg-stone-200"}`} />
                <span className={i <= reached ? "font-semibold" : "text-stone-400"}>{t.st[s]}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-2">
          <h2 className="font-bold">{t.items}</h2>
          {o.items.map((i) => (
            <div key={i.id} className="flex justify-between gap-2 text-sm">
              <span>
                {i.qty} × {tr(i, "name", lang)} ({tr(i, "size", lang)})
                {i.cake_text && <span className="block text-stone-500">✎ “{i.cake_text}”</span>}
              </span>
              <span className="shrink-0">{money(i.unit_price * i.qty, lang)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t pt-2 font-bold"><span>{t.total}</span><span>{money(o.total, lang)}</span></div>
        </div>
        <div className="card space-y-1 text-sm">
          <h2 className="mb-2 font-bold">{t.delivery}</h2>
          <p><b>{t.deliveryDate}:</b> {o.delivery_date} · <span dir="ltr">{o.time_slot}</span></p>
          <p><b>{t.address}:</b> {o.address}</p>
          <p><b>{t.phone}:</b> {o.phone}</p>
          <p><b>{t.payment}:</b> {t.pm[o.payment_method]}</p>
          {o.notes && <p><b>{t.notes}:</b> {o.notes}</p>}
        </div>
      </div>
    </div>
  );
}
