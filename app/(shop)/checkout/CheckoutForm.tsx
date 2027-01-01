"use client";
import { useRef, useState } from "react";
import Link from "next/link";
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
  const [slot, setSlot] = useState(SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a second tap before React re-renders
  const total = cart.reduce((n, i) => n + i.price * i.qty, 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const chosen = addresses.find((a) => a.id === addrId);
    const addr = chosen ?? newAddr;
    try {
      const orderId = mutate((db) => {
        if (!chosen && saveAddr) db.addresses.push({ ...newAddr, id: crypto.randomUUID(), user_id: userId });
        return placeOrder(db, userId, {
          items: cart.map((i) => ({ size_id: i.size_id, qty: i.qty, cake_text: "" })),
          method: "cod", date, slot, address: `${addr.address}, ${addr.city}`, phone: addr.phone, notes,
        });
      });
      router.push(`/orders/view?id=${orderId}&placed=1`);
      setCart([]);
    } catch (e) {
      setError(errorText(e));
      sending.current = false;
      setBusy(false);
    }
  }

  if (!cart.length)
    return (
      <div className="wrap section">
        <p className="mb-8 text-lg">{busy ? "" : t.cartEmpty}</p>
        {!busy && <Link href="/wholesale" className="btn">{t.openCatalog}</Link>}
      </div>
    );

  const field = (key: "address" | "city" | "phone" | "label", label: string, required = true) => (
    <div className={key === "address" ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} className="input" required={required} type={key === "phone" ? "tel" : "text"} dir={key === "phone" ? "ltr" : undefined}
        value={newAddr[key]} onChange={(e) => setNewAddr({ ...newAddr, [key]: e.target.value })} />
    </div>
  );

  return (
    <form onSubmit={submit} className="wrap py-12 md:py-20">
      <h1 className="h-page mb-12">{t.checkout}</h1>
      <div className="grid gap-14 lg:grid-cols-[1fr_24rem] lg:gap-20">
        <div className="space-y-16">
          <section className="space-y-7">
            <h2 className="text-2xl">{t.delivery}</h2>
            {addresses.length > 0 && (
              <div className="space-y-4">
                {addresses.map((a) => (
                  <label key={a.id} className="flex cursor-pointer items-start gap-3">
                    <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setAddrId(a.id)} className="mt-1.5 h-4 w-4" />
                    <span>{a.label && <b className="font-semibold">{a.label}<br /></b>}{a.address}, {a.city}<br /><span dir="ltr">{a.phone}</span></span>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center gap-3">
                  <input type="radio" name="addr" checked={addrId === "new"} onChange={() => setAddrId("new")} className="h-4 w-4" />
                  {t.newAddress}
                </label>
              </div>
            )}
            {addrId === "new" && (
              <div className="grid gap-5 sm:grid-cols-2">
                {field("address", t.address)}
                {field("city", t.city)}
                {field("phone", t.phone)}
                {field("label", t.label, false)}
                <label className="flex items-center gap-3 sm:col-span-2">
                  <input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="h-4 w-4" /> {t.saveAddress}
                </label>
              </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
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
              <textarea id="notes" className="input" rows={3} maxLength={500} aria-describedby="notes-hint" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <p id="notes-hint" className="muted mt-2">{t.notesHint}</p>
            </div>
          </section>
          <section>
            <h2 className="text-2xl">{t.payment}</h2>
            <p className="mt-5 font-medium">{t.cod}</p>
            <p className="muted mt-1">{t.codText}</p>
          </section>
        </div>

        <aside className="tint h-fit space-y-5 p-7">
          <h2 className="text-2xl">{t.items}</h2>
          {cart.map((i) => (
            <div key={i.size_id} className="flex justify-between gap-4">
              <span>{tr(i, "name", lang)}<span className="muted block">{t.qty}: {i.qty.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</span></span>
              <span className="shrink-0 tabular-nums">{money(i.price * i.qty, lang)}</span>
            </div>
          ))}
          <div className="line flex justify-between border-t pt-5 text-xl font-semibold"><span>{t.total}</span><span className="tabular-nums">{money(total, lang)}</span></div>
          {error && <p role="alert" className="error bg-white">{error}</p>}
          <button className="btn w-full" disabled={busy}>{t.placeOrder}</button>
        </aside>
      </div>
    </form>
  );
}
