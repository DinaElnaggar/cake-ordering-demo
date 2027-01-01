"use client";
import { useState } from "react";
import { useApp } from "@/components/Providers";
import { isPhone, normalizePhone, phoneTaken } from "@/lib/accounts";
import type { Address, Profile } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";

export default function AccountForms({ profile, addresses }: { profile: Profile; addresses: Address[] }) {
  const { t } = useApp();
  const [form, setForm] = useState({ full_name: profile.full_name, phone: profile.phone });
  const [addr, setAddr] = useState({ label: "", address: "", city: "", phone: "" });
  const [msg, setMsg] = useState("");

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(form.phone);
    if (!isPhone(phone)) return setMsg(t.err.invalidPhone);
    try {
      mutate((db) => {
        if (phoneTaken(db, phone, profile.id)) throw new Error(t.err.phoneTaken);
        Object.assign(db.profiles.find((p) => p.id === profile.id)!, { ...form, phone });
      });
      setMsg(t.saved);
    } catch (e) {
      setMsg(errorText(e));
    }
  }
  function addAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      mutate((db) => db.addresses.push({ ...addr, id: crypto.randomUUID(), user_id: profile.id }));
    } catch (e) {
      return setMsg(errorText(e));
    }
    setAddr({ label: "", address: "", city: "", phone: "" });
  }
  const remove = (id: string) => mutate((db) => { db.addresses = db.addresses.filter((a) => a.id !== id); });

  const addrField = (key: keyof typeof addr, label: string, required = true) => (
    <div className={key === "address" ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={`addr-${key}`}>{label}</label>
      <input id={`addr-${key}`} className="input" required={required} type={key === "phone" ? "tel" : "text"} dir={key === "phone" ? "ltr" : undefined}
        value={addr[key]} onChange={(e) => setAddr({ ...addr, [key]: e.target.value })} />
    </div>
  );

  return (
    <div className="grid gap-16 lg:grid-cols-2 lg:gap-24">
      <form onSubmit={saveProfile} className="h-fit space-y-6">
        {profile.business && <p className="text-xl font-semibold">{profile.business}</p>}
        {profile.email && <p className="muted">{profile.email}</p>}
        <div>
          <label className="label" htmlFor="full_name">{t.contactPerson}</label>
          <input id="full_name" className="input" autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="profile-phone">{t.phone}</label>
          <input id="profile-phone" className="input" type="tel" dir="ltr" required autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <button className="btn">{t.save}</button>
        {msg && <p role="status" className="font-medium">{msg}</p>}
      </form>
      <section>
        <h2 className="mb-6 text-2xl">{t.addresses}</h2>
        {addresses.map((a) => (
          <div key={a.id} className="line flex items-start justify-between gap-5 border-t py-5">
            <span>{a.label && <b className="font-semibold">{a.label}<br /></b>}{a.address}, {a.city}<br /><span dir="ltr">{a.phone}</span></span>
            <button className="link" aria-label={`${t.delete}: ${a.label || a.address}`} onClick={() => remove(a.id)}>{t.delete}</button>
          </div>
        ))}
        <form onSubmit={addAddress} className="line grid gap-5 border-t pt-8 sm:grid-cols-2">
          {addrField("address", t.address)}
          {addrField("city", t.city)}
          {addrField("phone", t.phone)}
          {addrField("label", t.label, false)}
          <button className="btn-outline justify-self-start sm:col-span-2">{t.addAddress}</button>
        </form>
      </section>
    </div>
  );
}
