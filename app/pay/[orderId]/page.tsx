import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import PayButtons from "./PayButtons";

// Stand-in for the payment provider's hosted page (Paymob in the real system).
export default async function PayPage({ params }: PageProps<"/pay/[orderId]">) {
  const { orderId } = await params;
  const { supabase, user } = await getSession();
  if (!user) redirect("/login");
  const { data: order } = await supabase.from("orders").select("id, number, total, payment_method, payment_status").eq("id", orderId).single();
  if (!order || order.payment_method !== "card") notFound();
  if (order.payment_status === "paid") redirect(`/orders/${order.id}`);

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-100 p-4" dir="ltr">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="flex items-center justify-between bg-slate-800 px-6 py-4 text-white">
          <span className="text-lg font-bold">🔒 DemoPay</span>
          <span className="text-sm text-white/70">Secure checkout</span>
        </div>
        <div className="space-y-4 p-6">
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <b>Simulated payment page.</b> In the real website this is the payment provider&apos;s hosted page. Card details
            never reach the shop&apos;s server. No real card is charged here.
          </div>
          <div className="flex justify-between text-sm text-slate-600">
            <span>Merchant: Sweet Layers</span>
            <span>Order #{order.number}</span>
          </div>
          <div className="text-3xl font-bold">{Number(order.total).toLocaleString()} EGP</div>
          <div className="space-y-2 opacity-70">
            <input className="input" disabled value="4242 4242 4242 4242" aria-label="Card number (demo)" />
            <div className="grid grid-cols-2 gap-2">
              <input className="input" disabled value="12 / 30" aria-label="Expiry (demo)" />
              <input className="input" disabled value="•••" aria-label="CVV (demo)" />
            </div>
          </div>
          {order.payment_status === "failed" && <p className="text-sm font-semibold text-red-700">The last attempt failed. Try again.</p>}
          <PayButtons orderId={order.id} total={Number(order.total)} />
        </div>
      </div>
    </main>
  );
}
