"use client";
import { useApp } from "./Providers";

// Demo stand-in for the WhatsApp provider: lists what would have been sent on WhatsApp. Customers only see their own.
export default function Outbox({ title, hint, empty }: { title: string; hint: string; empty: string }) {
  const { db, me } = useApp();
  const emails = db.outbox.filter((m) => me && (me.role !== "customer" || m.to_email === me.phone)).reverse().slice(0, 100);
  return (
    <div className="space-y-8" dir="ltr">
      <div>
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {!emails.length && <p className="card">{empty}</p>}
      {emails.map((m) => (
        <details key={m.id} className="card p-0">
          <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
            <b>{m.subject}</b>
            <span className="text-sm text-muted">to {m.to_email}</span>
            <span className="ms-auto text-sm text-muted">{new Date(m.created_at).toLocaleString("en-GB")}</span>
          </summary>
          <pre className="whitespace-pre-wrap border-t border-line px-5 py-4 font-sans text-sm">{m.body}</pre>
        </details>
      ))}
    </div>
  );
}
