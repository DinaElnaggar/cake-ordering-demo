"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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
