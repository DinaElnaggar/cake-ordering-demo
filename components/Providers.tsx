"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/dict";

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
  price: number; // display only; the database recomputes the real price
  units?: number; // pieces per item (packs); missing in carts saved before packs existed
  image_url: string | null;
};

type Ctx = {
  lang: Lang;
  t: (typeof dict)["en"];
  cart: CartItem[];
  setCart: (items: CartItem[]) => void;
};

const AppContext = createContext<Ctx | null>(null);

export function Providers({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const [cart, setCartState] = useState<CartItem[]>([]);
  // Cart lives in localStorage, which only exists after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      setCartState(JSON.parse(localStorage.getItem("cart") || "[]"));
    } catch {
      setCartState([]);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  const setCart = (items: CartItem[]) => {
    setCartState(items);
    localStorage.setItem("cart", JSON.stringify(items));
  };
  return <AppContext.Provider value={{ lang, t: dict[lang], cart, setCart }}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext)!;
