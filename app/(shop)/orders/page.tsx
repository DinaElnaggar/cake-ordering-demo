import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n";
import { money } from "@/lib/dict";
import { PayBadge, StatusBadge } from "@/components/Badges";

export default async function OrdersPage() {
  const { lang, t } = await getT();
  const { supabase, user } = await getSession();
  if (!user) redirect("/login?next=/orders");
  const { data: orders } = await supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.myOrders}</h1>
      {!orders?.length && <p className="card">{t.noOrders}</p>}
      {orders?.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="card flex flex-wrap items-center gap-4 hover:shadow-md">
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
