"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrder } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";

export default function PayButtons({ orderId, total }: { orderId: string; total: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay(success: boolean) {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1200)); // feels like a gateway round trip
    try {
      mutate((db) => updateOrder(db, orderId, { payment_status: success ? "paid" : "failed" }));
      router.push(`/orders/view?id=${orderId}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="btn w-full bg-slate-800 py-3 hover:bg-slate-900" disabled={busy} onClick={() => pay(true)}>
        {busy ? "Processing…" : `Pay ${total.toLocaleString()} EGP`}
      </button>
      <button className="w-full cursor-pointer py-2 text-sm text-slate-500 underline" disabled={busy} onClick={() => pay(false)}>
        Simulate a declined card
      </button>
    </div>
  );
}
