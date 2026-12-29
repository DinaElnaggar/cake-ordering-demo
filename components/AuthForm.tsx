"use client";
import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import { checkLogin, createAccount } from "@/lib/accounts";
import { errorText, switchUser } from "@/lib/store";

type FormState = { error: string } | undefined;

// Only allow local paths as the redirect target.
const safeNext = (next: string) => (/^\/(?![/\\])/.test(next) ? next : "/");

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useApp();
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, busy] = useActionState(async (_: FormState, fd: FormData): Promise<FormState> => {
    const get = (k: string) => String(fd.get(k) ?? "");
    try {
      if (mode === "login") {
        const id = await checkLogin(get("identifier"), get("password"));
        if (!id) return { error: t.err.invalidLogin };
        switchUser(id, safeNext(next));
      } else {
        const result = await createAccount({ full_name: get("full_name"), phone: get("phone"), email: get("email"), password: get("password") });
        if ("error" in result) return { error: t.err[result.error] };
        switchUser(result.id, safeNext(next));
      }
    } catch (e) {
      return { error: errorText(e) };
    }
  }, undefined);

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
