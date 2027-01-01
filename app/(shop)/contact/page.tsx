"use client";
import { useState } from "react";
import { useApp } from "@/components/Providers";
import { contactMessage } from "@/lib/db";
import { errorText, mutate } from "@/lib/store";

export default function ContactPage() {
  const { t } = useApp();
  const [form, setForm] = useState({ name: "", phone: "", text: "" });
  const [state, setState] = useState<{ sent?: boolean; error?: string }>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      mutate((db) => contactMessage(db, form));
      setForm({ name: "", phone: "", text: "" });
      setState({ sent: true });
    } catch (e) {
      setState({ error: errorText(e) });
    }
  }

  return (
    <div className="wrap grid gap-14 py-16 md:py-24 lg:grid-cols-2 lg:gap-24">
      <div>
        <h1 className="h-page">{t.contactTitle}</h1>
        <p className="muted mt-5 max-w-md text-lg">{t.contactText}</p>
        <dl className="mt-12 space-y-7 text-lg">
          <div><dt className="muted">{t.phone}</dt><dd><span dir="ltr">01000000000</span></dd></div>
          <div><dt className="muted">{t.whatsapp}</dt><dd><span dir="ltr">01000000000</span></dd></div>
          <div><dt className="muted">{t.address}</dt><dd>{t.officeAddress}</dd></div>
        </dl>
      </div>
      <form onSubmit={submit} className="space-y-6">
        <div><label className="label" htmlFor="name">{t.name}</label><input id="name" className="input" required maxLength={100} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="phone">{t.phone}</label><input id="phone" type="tel" dir="ltr" className="input" required maxLength={20} autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><label className="label" htmlFor="text">{t.message}</label><textarea id="text" className="input" rows={6} required maxLength={1000} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></div>
        {state.error && <p role="alert" className="error">{state.error}</p>}
        {state.sent && <p role="status" className="tint p-4 font-medium">{t.sent}</p>}
        <button className="btn">{t.send}</button>
      </form>
    </div>
  );
}
