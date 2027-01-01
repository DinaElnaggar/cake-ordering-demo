"use client";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import { money, STATUSES, tr } from "@/lib/dict";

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
  const facts = [
    [t.address, o.address], [t.phone, o.phone], [t.deliveryDate, `${o.delivery_date}, ${o.time_slot}`],
    [t.payment, `${t.pm[o.payment_method]}, ${t.ps[o.payment_status]}`], [t.notes, o.notes],
  ].filter(([, v]) => v);

  return (
    <div className="wrap py-12 md:py-20">
      {placed && (
        <div role="status" className="on-brand mb-16 bg-brand p-8 text-white md:p-12">
          <p className="max-w-2xl text-2xl font-semibold">{t.orderPlaced}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/orders" className="btn-light">{t.done}</Link>
            <Link href="/wholesale" className="btn-ghost">{t.newOrder}</Link>
          </div>
        </div>
      )}
      <h1 className="h-page">{t.order} {o.number}</h1>

      {o.status === "cancelled" ? <p className="mt-8 text-xl font-semibold">{t.st.cancelled}</p> : (
        <ol className="mt-12 grid gap-4 md:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s} aria-current={i === reached ? "step" : undefined}
              className={`border-t-4 pt-3 ${i <= reached ? "border-brand" : "line muted"} ${i === reached ? "font-semibold text-brand" : ""}`}>{t.st[s]}</li>
          ))}
        </ol>
      )}

      <div className="mt-20 grid gap-16 lg:grid-cols-2 lg:gap-24">
        <section>
          <h2 className="mb-6 text-2xl">{t.items}</h2>
          {o.items.map((i) => (
            <div key={i.id} className="line flex justify-between gap-5 border-t py-5">
              <span>{tr(i, "name", lang)}<span className="muted block">{tr(i, "size", lang)}</span><span className="muted block">{t.qty}: {i.qty.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</span></span>
              <span className="shrink-0 tabular-nums">{money(i.unit_price * i.qty, lang)}</span>
            </div>
          ))}
          <div className="line flex justify-between border-t pt-5 text-xl font-semibold"><span>{t.total}</span><span className="tabular-nums">{money(o.total, lang)}</span></div>
        </section>
        <section>
          <h2 className="mb-6 text-2xl">{t.delivery}</h2>
          <dl>
            {facts.map(([k, v]) => <div key={k} className="line border-t py-4"><dt className="muted">{k}</dt><dd><bdi>{v}</bdi></dd></div>)}
          </dl>
        </section>
      </div>
    </div>
  );
}
