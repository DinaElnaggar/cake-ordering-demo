"use client";
import { startTransition, useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import { checkLogin, createAccount } from "@/lib/accounts";
import { GOVERNORATES } from "@/lib/dict";
import { errorText, switchUser } from "@/lib/store";

type FormState = { error: string } | undefined;

// Only allow local paths as the redirect target.
const safeNext = (next: string) => (/^\/(?![/\\])/.test(next) ? next : "/wholesale");

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t, lang } = useApp();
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
        const result = await createAccount({
          full_name: get("full_name"), phone: get("phone"), email: get("email"), password: get("password"),
          trader: {
            business: get("business"), whatsapp: get("whatsapp"), consent: fd.has("consent"), city: `${get("district")}, ${get("governorate")}`,
            address: [get("address"), get("area"), get("landmark")].filter(Boolean).join(", "),
          },
        });
        if ("error" in result) return { error: t.err[result.error] };
        switchUser(result.id, "/wholesale");
      }
    } catch (e) {
      return { error: errorText(e) };
    }
  }, undefined);

  // React resets a form after its action runs, so a failed request would lose what was typed.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  const field = (name: string, label: string, type = "text", required = true, hint?: string, autoComplete?: string) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} className="input" required={required} autoComplete={autoComplete} aria-describedby={hint ? `${name}-hint` : undefined}
        minLength={name === "password" ? 6 : undefined} dir={type === "tel" ? "ltr" : undefined} />
      {hint && <p id={`${name}-hint`} className="muted mt-2">{hint}</p>}
    </div>
  );
  const error = state?.error && <p role="alert" className="error">{state.error}</p>;

  if (mode === "login")
    return (
      <form onSubmit={submit} className="mx-auto max-w-lg space-y-7 px-5 py-16 md:py-28">
        <h1 className="h-page">{t.login}</h1>
        {field("identifier", t.phoneOrEmail, "text", true, undefined, "username")}
        {field("password", t.password, "password", true, undefined, "current-password")}
        {error}
        <button className="btn w-full" disabled={busy}>{t.login}</button>
        <p>{t.noAccount} <Link className="link" href="/register">{t.requestAccount}</Link></p>
      </form>
    );

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-10 px-5 py-16 md:py-24">
      <div>
        <h1 className="h-page">{t.register}</h1>
        <p className="muted mt-5 text-lg">{t.registerText}</p>
      </div>
      <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
        {field("business", t.business, "text", true, undefined, "organization")}
        <div>
          <label className="label" htmlFor="type">{t.businessType}</label>
          <select id="type" name="type" className="input"><option>{t.trader}</option><option>{t.distributor}</option></select>
        </div>
        {field("full_name", t.contactPerson, "text", true, undefined, "name")}
        {field("phone", t.phone, "tel", true, undefined, "tel")}
        {field("whatsapp", t.whatsapp, "tel", true, undefined, "tel")}
        {field("email", t.emailOptional, "email", false, undefined, "email")}
        <div>
          <label className="label" htmlFor="governorate">{t.governorate}</label>
          <select id="governorate" name="governorate" className="input">
            {GOVERNORATES.map(([en, ar]) => <option key={en} value={lang === "ar" ? ar : en}>{lang === "ar" ? ar : en}</option>)}
          </select>
        </div>
        {field("district", t.district)}
        {field("area", t.area)}
        {field("address", t.businessAddress, "text", true, undefined, "street-address")}
        {field("landmark", t.landmark, "text", false)}
        {field("password", t.password, "password", true, t.passwordHint, "new-password")}
        {field("national_id", t.nationalId, "file", false, t.docHint)}
        {field("commercial_doc", t.commercialDoc, "file", false, t.docHint)}
      </div>
      <label className="flex items-start gap-3"><input type="checkbox" name="consent" className="mt-1.5 h-4 w-4" /><span>{t.consent} <Link href="/privacy" className="link">{t.privacyTitle}</Link></span></label>
      {error}
      <button className="btn" disabled={busy}>{t.submitRequest}</button>
      <p>{t.haveAccount} <Link className="link" href="/login">{t.login}</Link></p>
    </form>
  );
}
