import { mutate, getSnapshot } from "./store";
import type { Db, Role } from "./db";
import { dict } from "./dict";

export type AccountError = keyof (typeof dict)["en"]["err"];

export const normalizePhone = (raw: string) => raw.replace(/[^\d]/g, "");
export const isPhone = (p: string) => /^\d{8,15}$/.test(p);
const isEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export const phoneTaken = (db: Db, phone: string, exceptId?: string) => db.profiles.some((p) => p.phone === phone && p.id !== exceptId);

// Visitors may type a password they use elsewhere, so only a salted hash is kept, even though it never leaves the browser.
async function hashPassword(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 600000 }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}

// A wholesale request: the account exists but cannot order until it is approved.
export type TraderRequest = { business: string; whatsapp: string; address: string; city: string; consent: boolean };

export async function createAccount(input: { full_name: string; phone: string; email: string; password: string; trader?: TraderRequest }, role: Role = "customer"): Promise<{ id: string } | { error: AccountError }> {
  const full_name = input.full_name.trim();
  const phone = normalizePhone(input.phone);
  const email = input.email.trim().toLowerCase();
  if (!full_name) return { error: "nameRequired" };
  if (!isPhone(phone)) return { error: "invalidPhone" };
  if (email && !isEmail(email)) return { error: "invalidEmail" };
  if (input.password.length < 6) return { error: "shortPassword" };
  const trader = input.trader;
  const whatsapp = normalizePhone(trader?.whatsapp ?? "");
  if (trader && !isPhone(whatsapp)) return { error: "invalidPhone" };
  const salt = crypto.randomUUID();
  const hash = await hashPassword(input.password, salt);
  return mutate((db) => {
    if (phoneTaken(db, phone)) return { error: "phoneTaken" as const };
    if (email && db.profiles.some((p) => p.email === email)) return { error: "emailTaken" as const };
    const id = crypto.randomUUID();
    db.profiles.push({ id, full_name, phone, email: email || null, role, created_at: new Date().toISOString(), password: { salt, hash },
      ...(trader && { pending: true, business: trader.business.trim(), whatsapp, consent_at: trader.consent ? new Date().toISOString() : null }) });
    if (trader) db.addresses.push({ id: crypto.randomUUID(), user_id: id, label: trader.business.trim(), address: trader.address, city: trader.city, phone });
    return { id };
  });
}

// Returns the user id, or null when the phone/email or password is wrong.
export async function checkLogin(identifier: string, password: string) {
  const id = identifier.trim();
  const { db } = getSnapshot();
  const user = db.profiles.find((p) => (id.includes("@") ? p.email === id.toLowerCase() : p.phone === normalizePhone(id)));
  if (!user?.password) return null;
  return (await hashPassword(password, user.password.salt)) === user.password.hash ? user.id : null;
}
