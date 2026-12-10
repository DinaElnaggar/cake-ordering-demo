"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [f, setF] = useState({ email: "", password: "", full_name: "", phone: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
        : await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.full_name, phone: f.phone } } });
    setBusy(false);
    if (error) return setError(error.message);
    if (!data.session) return setError("Email confirmation is enabled in Supabase. Disable it for the demo (see README).");
    // Only allow local paths as the redirect target.
    router.push(next?.startsWith("/") && !next.startsWith("//") ? next : "/");
    router.refresh();
  }

  const field = (k: keyof typeof f, label: string, type = "text") => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      <input id={k} type={type} className="input" required={k !== "phone"} minLength={k === "password" ? 6 : undefined}
        value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </div>
  );

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">{mode === "login" ? t.login : t.register}</h1>
      {mode === "register" && field("full_name", t.fullName)}
      {field("email", t.email, "email")}
      {mode === "register" && field("phone", t.phone, "tel")}
      {field("password", t.password, "password")}
      {params.get("demo_error") && !error && (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">Demo login is not configured: check DEMO_PASSWORD in the hosting settings.</p>
      )}
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "…" : mode === "login" ? t.login : t.register}</button>
      <p className="text-center text-sm">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link className="font-semibold text-brand" href={`/${mode === "login" ? "register" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
          {mode === "login" ? t.register : t.login}
        </Link>
      </p>
    </form>
  );
}
