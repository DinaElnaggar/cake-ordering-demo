"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dict, STATUSES } from "@/lib/dict";

export default function OrderActions({ id, status, paymentStatus, paymentMethod }: { id: string; status: string; paymentStatus: string; paymentMethod: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(change: Record<string, string>) {
    setBusy(true);
    setError("");
    const { error } = await createClient().from("orders").update(change).eq("id", id);
    setBusy(false);
    if (error) return setError(error.message);
    router.refresh();
  }

  return (
    <div className="card flex flex-wrap items-center gap-2">
      <span className="me-2 font-semibold">Update status:</span>
      {STATUSES.map((s) => (
        <button key={s} disabled={busy || s === status || status === "cancelled"} onClick={() => update({ status: s })}
          className={s === status ? "btn btn-sm" : "btn-outline btn-sm"}>{dict.en.st[s]}</button>
      ))}
      {paymentMethod === "cod" && paymentStatus !== "paid" && (
        <button disabled={busy} onClick={() => update({ payment_status: "paid" })} className="btn btn-sm ms-auto bg-emerald-600 hover:bg-emerald-700">
          💵 Mark cash collected
        </button>
      )}
      {error && <p className="w-full text-sm text-red-700">{error}</p>}
    </div>
  );
}
