import { seed, type Db } from "./db";
import type { Lang } from "./dict";

// Keeps the demo data in localStorage and tells React about changes, including changes made in other tabs.
// The logged-in user is per tab (sessionStorage), so one window can be the customer and another the owner.
const DB = "sweet-layers-db-v1";
const LANG = "sweet-layers-lang";
const USER = "sweet-layers-user";

export type Snapshot = { db: Db; lang: Lang; userId: string };

let snap: Snapshot | null = null;
const listeners = new Set<() => void>();

const readDb = (): Db => {
  const raw = localStorage.getItem(DB);
  if (raw) return JSON.parse(raw);
  const db = seed();
  localStorage.setItem(DB, JSON.stringify(db));
  return db;
};
const readLang = (): Lang => (localStorage.getItem(LANG) === "ar" ? "ar" : "en");

function set(change: Partial<Snapshot>) {
  snap = { ...getSnapshot(), ...change };
  listeners.forEach((l) => l());
}

export function getSnapshot(): Snapshot {
  if (!snap) {
    // A new tab starts as the last user who logged in, then keeps its own login.
    const userId = sessionStorage.getItem(USER) ?? localStorage.getItem(USER) ?? "";
    sessionStorage.setItem(USER, userId);
    snap = { db: readDb(), lang: readLang(), userId };
  }
  return snap;
}

function onStorage(e: StorageEvent) {
  if (e.key === DB || e.key === null) set({ db: readDb() });
  if (e.key === LANG) set({ lang: readLang() });
}

export function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

// Runs a change on a fresh copy; if it throws, nothing is saved.
export function mutate<T>(change: (db: Db) => T): T {
  const db = readDb();
  const result = change(db);
  try {
    localStorage.setItem(DB, JSON.stringify(db));
  } catch {
    throw new Error("This browser's storage is full. Use a smaller photo or reset the demo data.");
  }
  set({ db });
  return result;
}

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Logs in (or out, with "") and loads the given page fresh, so the old page's guard can't redirect in between.
export function switchUser(userId: string, path: string) {
  sessionStorage.setItem(USER, userId);
  localStorage.setItem(USER, userId);
  window.location.assign(BASE + path.replace(/\/?(\?|$)/, "/$1"));
}

export function setLang(lang: Lang) {
  localStorage.setItem(LANG, lang);
  set({ lang });
}

export function resetDemo() {
  mutate((db) => Object.assign(db, seed()));
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
