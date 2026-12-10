"use client";
import Link from "next/link";
import { useApp } from "./Providers";

export default function CartLink() {
  const { t, cart } = useApp();
  const count = cart.reduce((n, i) => n + i.qty, 0);
  return (
    <Link href="/cart" className="relative">
      {t.cart}
      {count > 0 && <span className="badge ms-1 bg-brand text-white">{count}</span>}
    </Link>
  );
}
