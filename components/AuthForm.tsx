"use client";
import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import { login, register } from "@/app/actions";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useApp();
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, busy] = useActionState(mode === "login" ? login : register, undefined);

  const field = (name: string, label: string, type = "text", required = true, hint?: string) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} className="input" required={required}
        minLength={name === "password" ? 6 : undefined} dir={type === "tel" ? "ltr" : undefined}
        autoComplete={name === "password" ? (mode === "login" ? "current-password" : "new-password") : undefined} />
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );

  return (
    <form action={action} className="card mx-auto max-w-md space-y-4">
      <input type="hidden" name="next" value={next} />
      <h1 className="text-2xl font-bold">{mode === "login" ? t.login : t.register}</h1>
      {mode === "login" ? (
        field("identifier", t.phoneOrEmail)
      ) : (
        <>
          {field("full_name", t.fullName)}
          {field("phone", t.phone, "tel")}
          {field("email", t.emailOptional, "email", false, t.emailOptionalHint)}
        </>
      )}
      {field("password", t.password, "password")}
      {params.get("demo_error") && !state?.error && (
        <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">Demo login is not configured: check DEMO_PASSWORD in the hosting settings.</p>
      )}
      {state?.error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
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
