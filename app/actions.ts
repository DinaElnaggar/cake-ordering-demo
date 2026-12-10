"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAccount, loginEmailFor } from "@/lib/accounts";
import { getT } from "@/lib/i18n";

const DEMO_ROLES = ["customer", "owner", "staff"];

export async function demoLogin(formData: FormData) {
  const role = String(formData.get("role"));
  if (!DEMO_ROLES.includes(role)) throw new Error("Unknown demo role");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: `${role}@sweetlayers.demo`,
    password: process.env.DEMO_PASSWORD!,
  });
  // A crash page would derail a live demo; send them to the login page with a hint instead.
  if (error) {
    console.error("Demo login failed:", error.message, process.env.DEMO_PASSWORD ? "" : "(DEMO_PASSWORD is not set)");
    redirect("/login?demo_error=1");
  }
  revalidatePath("/", "layout");
  redirect(role === "customer" ? "/" : "/admin");
}

export async function setLang(formData: FormData) {
  const lang = formData.get("lang") === "ar" ? "ar" : "en";
  (await cookies()).set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function resetDemo() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reset_demo"); // the function itself checks the caller is the owner
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export type FormState = { error?: string } | undefined;

// Only allow local paths as the redirect target.
const safeNext = (next: FormDataEntryValue | null) => {
  const n = String(next ?? "");
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
};

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const email = await loginEmailFor(String(formData.get("identifier") ?? ""));
  const supabase = await createClient();
  const { error } = email
    ? await supabase.auth.signInWithPassword({ email, password: String(formData.get("password") ?? "") })
    : { error: true };
  if (error) return { error: t.err.invalidLogin };
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const get = (k: string) => String(formData.get(k) ?? "");
  const result = await createAccount({ full_name: get("full_name"), phone: get("phone"), email: get("email"), password: get("password") });
  if ("error" in result) return { error: t.err[result.error!] };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: result.loginEmail, password: get("password") });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}
