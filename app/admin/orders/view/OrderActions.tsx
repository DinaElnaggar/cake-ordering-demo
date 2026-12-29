"use client";
import { useState } from "react";
import { updateOrder } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";
import { dict, STATUSES } from "@/lib/dict";

export default function OrderActions({ id, status, paymentStatus, paymentMethod }: { id: string; status: string; paymentStatus: string; paymentMethod: string }) {
  const [error, setError] = useState("");

  function update(change: Parameters<typeof updateOrder>[2]) {
    setError("");
    try {
      mutate((db) => updateOrder(db, id, change));
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <div className="card flex flex-wrap items-center gap-2">
      <span className="me-2 font-semibold">Update status:</span>
      {STATUSES.map((s) => (
        <button key={s} disabled={s === status || status === "cancelled"} onClick={() => update({ status: s })}
          className={s === status ? "btn btn-sm" : "btn-outline btn-sm"}>{dict.en.st[s]}</button>
      ))}
      {paymentMethod === "cod" && paymentStatus !== "paid" && (
        <button onClick={() => update({ payment_status: "paid" })} className="btn btn-sm ms-auto bg-emerald-600 hover:bg-emerald-700">
          💵 Mark cash collected
        </button>
      )}
      {error && <p className="w-full text-sm text-red-700">{error}</p>}
    </div>
  );
}
