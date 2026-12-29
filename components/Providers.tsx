"use client";
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { dict, type Lang } from "@/lib/dict";
import type { Db, Profile } from "@/lib/db";
import { getSnapshot, subscribe } from "@/lib/store";

export type CartItem = {
  key: string; // size id + cake text, so the same cake with different text is a separate line
  size_id: number;
  product_id: number;
  qty: number;
  cake_text: string;
  name_en: string;
  name_ar: string;
  size_en: string;
  size_ar: string;
  price: number; // display only; placeOrder recomputes the real price
  units?: number; // pieces per item (packs); missing in carts saved before packs existed
  image_url: string | null;
};

type Ctx = {
  lang: Lang;
  t: (typeof dict)["en"];
  db: Db;
  me: Profile | null;
  cart: CartItem[];
  setCart: (items: CartItem[]) => void;
};

const CART = "sweet-layers-cart";
const AppContext = createContext<Ctx | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const lang = snap?.lang ?? "en";
  const [cart, setCartState] = useState<CartItem[]>([]);
  // Cart lives in localStorage, which only exists after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      setCartState(JSON.parse(localStorage.getItem(CART) || "[]"));
    } catch {
      setCartState([]);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setCart = (items: CartItem[]) => {
    setCartState(items);
    localStorage.setItem(CART, JSON.stringify(items));
  };
  if (!snap) return null; // the data only exists in the browser, so the prerendered page is empty
  const me = snap.db.profiles.find((p) => p.id === snap.userId) ?? null;
  return <AppContext.Provider value={{ lang, t: dict[lang], db: snap.db, me, cart, setCart }}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext)!;
