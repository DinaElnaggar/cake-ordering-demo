"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/Providers";
import { addDays, placeOrder, type Address } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";
import { money, SLOTS, tr } from "@/lib/dict";

export default function CheckoutForm({ userId, addresses, phone }: { userId: string; addresses: Address[]; phone: string }) {
  const { lang, t, cart, setCart } = useApp();
  const router = useRouter();
  const [addrId, setAddrId] = useState(addresses[0]?.id ?? "new");
  const [newAddr, setNewAddr] = useState({ label: "", address: "", city: "", phone });
  const [saveAddr, setSaveAddr] = useState(true);
  const [date, setDate] = useState(addDays(1));
  const [slot, setSlot] = useState(SLOTS[2]);
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState<"cod" | "card">("cod");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((n, i) => n + i.price * i.qty, 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const chosen = addresses.find((a) => a.id === addrId);
    const addr = chosen ?? newAddr;
    try {
      const orderId = mutate((db) => {
        if (!chosen && saveAddr) db.addresses.push({ ...newAddr, id: crypto.randomUUID(), user_id: userId });
        return placeOrder(db, userId, {
          items: cart.map((i) => ({ size_id: i.size_id, qty: i.qty, cake_text: i.cake_text })),
          method, date, slot, address: `${addr.address}, ${addr.city}`, phone: addr.phone, notes,
        });
      });
      router.push(method === "card" ? `/pay?id=${orderId}` : `/orders/view?id=${orderId}&placed=1`);
      setCart([]);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  if (!cart.length) return <div className="card">{t.cartEmpty}</div>;

  return (
    <form onSubmit={submit} className="grid gap-6 md:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <section className="card space-y-4">
          <h2 className="text-lg font-bold">{t.delivery}</h2>
          {addresses.length > 0 && (
            <div className="space-y-2">
              {addresses.map((a) => (
                <label key={a.id} className="flex cursor-pointer items-start gap-2">
                  <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setAddrId(a.id)} className="mt-1.5" />
                  <span><b>{a.label || t.savedAddress}</b> · {a.address}, {a.city} · {a.phone}</span>
                </label>
              ))}
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="addr" checked={addrId === "new"} onChange={() => setAddrId("new")} />
                <b>{t.newAddress}</b>
              </label>
            </div>
          )}
          {addrId === "new" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input sm:col-span-2" placeholder={t.address} required value={newAddr.address}
                onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })} />
              <input className="input" placeholder={t.city} required value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
              <input className="input" placeholder={t.phone} required value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
              <input className="input" placeholder={t.label} value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> {t.saveAddress}
              </label>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="date">{t.deliveryDate}</label>
              <input id="date" type="date" className="input" required min={addDays(1)} max={addDays(60)} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="slot">{t.timeSlot}</label>
              <select id="slot" className="input" value={slot} onChange={(e) => setSlot(e.target.value)}>
                {SLOTS.map((s) => <option key={s} value={s} dir="ltr">{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="notes">{t.notes}</label>
            <textarea id="notes" className="input" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="text-lg font-bold">{t.payment}</h2>
          {(["cod", "card"] as const).map((m) => (
            <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${method === m ? "border-brand bg-brand/5" : "border-stone-200"}`}>
              <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} />
              <span className="font-semibold">{m === "cod" ? `💵 ${t.cod}` : `💳 ${t.card}`}</span>
            </label>
          ))}
        </section>
      </div>

      <aside className="card h-fit space-y-3">
        {cart.map((i) => (
          <div key={i.key} className="flex justify-between gap-2 text-sm">
            <span>{i.qty} × {tr(i, "name", lang)} <span className="text-stone-500">({tr(i, "size", lang)})</span></span>
            <span className="shrink-0">{money(i.price * i.qty, lang)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t pt-3 text-lg font-bold"><span>{t.total}</span><span>{money(total, lang)}</span></div>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button className="btn w-full py-3" disabled={busy}>{busy ? "…" : t.placeOrder}</button>
      </aside>
    </form>
  );
}
