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

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={saveProfile} className="card h-fit space-y-3">
        <h1 className="text-xl font-bold">{t.account}</h1>
        {profile.email && <p className="text-sm text-stone-500">{profile.email}</p>}
        <input className="input" placeholder={t.fullName} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <input className="input" type="tel" dir="ltr" required placeholder={t.phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <button className="btn">{t.save}</button>
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      </form>
      <div className="card space-y-3">
        <h2 className="text-xl font-bold">{t.addresses}</h2>
        {addresses.map((a) => (
          <div key={a.id} className="flex items-start justify-between gap-2 rounded-lg bg-stone-50 p-3 text-sm">
            <span><b>{a.label}</b> {a.address}, {a.city} · {a.phone}</span>
            <button className="cursor-pointer text-red-700" onClick={() => remove(a.id)}>{t.delete}</button>
          </div>
        ))}
        <form onSubmit={addAddress} className="grid gap-2 border-t pt-3 sm:grid-cols-2">
          <input className="input sm:col-span-2" placeholder={t.address} required value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} />
          <input className="input" placeholder={t.city} required value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} />
          <input className="input" placeholder={t.phone} required value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} />
          <input className="input" placeholder={t.label} value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} />
          <button className="btn-outline">{t.addAddress}</button>
        </form>
      </div>
    </div>
  );
}
