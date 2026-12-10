import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import { money, STATUSES, tr } from "@/lib/dict";
import { PayBadge } from "@/components/Badges";

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const { placed } = await searchParams;
  const { lang, t } = await getT();
  const { supabase, user } = await getSession();
  if (!user) redirect("/login");
  const { data: o } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).single();
  if (!o) notFound();
  const steps = STATUSES.filter((s) => s !== "cancelled");
  const reached = steps.indexOf(o.status);

  return (
    <div className="space-y-6">
      {placed && <div className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">✓ {t.orderPlaced}</div>}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{t.order} #{o.number}</h1>
        <PayBadge s={o.payment_status} t={t} />
        {o.payment_method === "card" && o.payment_status !== "paid" && o.status !== "cancelled" && (
          <Link href={`/pay/${o.id}`} className="btn btn-sm">{t.payNow}</Link>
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
          {o.order_items.map((i: Record<string, string | number>) => (
            <div key={i.id} className="flex justify-between gap-2 text-sm">
              <span>
                {i.qty} × {tr(i, "name", lang)} ({tr(i, "size", lang)})
                {i.cake_text && <span className="block text-stone-500">✎ “{i.cake_text}”</span>}
              </span>
              <span className="shrink-0">{money(Number(i.unit_price) * Number(i.qty), lang)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t pt-2 font-bold"><span>{t.total}</span><span>{money(o.total, lang)}</span></div>
        </div>
        <div className="card space-y-1 text-sm">
          <h2 className="mb-2 font-bold">{t.delivery}</h2>
          <p><b>{t.deliveryDate}:</b> {o.delivery_date} · <span dir="ltr">{o.time_slot}</span></p>
          <p><b>{t.address}:</b> {o.address}</p>
          <p><b>{t.phone}:</b> {o.phone}</p>
          <p><b>{t.payment}:</b> {t.pm[o.payment_method as "cod" | "card"]}</p>
          {o.notes && <p><b>{t.notes}:</b> {o.notes}</p>}
        </div>
      </div>
    </div>
  );
}
