import { createAdminClient } from "./supabase/admin";

// Supabase logins need an email. Phone-only accounts get this placeholder; the database
// (nullif_placeholder in schema.sql) keeps it out of profiles so no email is ever sent to it.
const PHONE_DOMAIN = "phone.sweetlayers.app";

export type AccountError = "nameRequired" | "invalidPhone" | "invalidEmail" | "shortPassword" | "phoneTaken" | "emailTaken" | "invalidLogin";

export const normalizePhone = (raw: string) => raw.replace(/[^\d]/g, "");
const isPhone = (p: string) => /^\d{8,15}$/.test(p);
const isEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export async function createAccount(input: { full_name: string; phone: string; email: string; password: string }) {
  const full_name = input.full_name.trim();
  const phone = normalizePhone(input.phone);
  const email = input.email.trim().toLowerCase();
  if (!full_name) return { error: "nameRequired" as AccountError };
  if (!isPhone(phone)) return { error: "invalidPhone" as AccountError };
  if (email && !isEmail(email)) return { error: "invalidEmail" as AccountError };
  if (input.password.length < 6) return { error: "shortPassword" as AccountError };

  const admin = createAdminClient();
  const { data: taken } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  if (taken) return { error: "phoneTaken" as AccountError };

  const loginEmail = email || `${phone}@${PHONE_DOMAIN}`;
  const { data, error } = await admin.auth.admin.createUser({
    email: loginEmail, password: input.password, email_confirm: true, user_metadata: { full_name, phone },
  });
  if (error) {
    if (/already|registered|exists/i.test(error.message)) return { error: (email ? "emailTaken" : "phoneTaken") as AccountError };
    throw error;
  }
  return { id: data.user.id, loginEmail };
}

// Turns "phone or email" into the email Supabase logs in with. Null when no such account.
export async function loginEmailFor(identifier: string) {
  const id = identifier.trim();
  if (id.includes("@")) return id.toLowerCase();
  const phone = normalizePhone(id);
  if (!isPhone(phone)) return null;
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  if (!profile) return null;
  const { data } = await admin.auth.admin.getUserById(profile.id);
  return data.user?.email ?? null;
}
