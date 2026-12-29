"use client";
import { useApp } from "./Providers";

// Demo stand-in for the email provider: lists what would have been emailed. Customers only see their own.
export default function Outbox({ title, hint, empty }: { title: string; hint: string; empty: string }) {
  const { db, me } = useApp();
  const emails = db.outbox.filter((m) => me && (me.role !== "customer" || m.to_email === me.email)).reverse().slice(0, 100);
  return (
    <div className="space-y-4" dir="ltr">
      <div>
        <h1 className="text-2xl font-bold">📧 {title}</h1>
        <p className="text-sm text-stone-500">{hint}</p>
      </div>
      {!emails.length && <p className="card">{empty}</p>}
      {emails.map((m) => (
        <details key={m.id} className="card p-0">
          <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
            <b>{m.subject}</b>
            <span className="text-sm text-stone-500">to {m.to_email}</span>
            <span className="ms-auto text-xs text-stone-400">{new Date(m.created_at).toLocaleString("en-GB")}</span>
          </summary>
          <pre className="whitespace-pre-wrap border-t border-stone-100 px-5 py-4 font-sans text-sm">{m.body}</pre>
        </details>
      ))}
    </div>
  );
}
