"use client";
import { useApp } from "@/components/Providers";
import { useUser } from "@/lib/guard";
import CheckoutForm from "./CheckoutForm";

export default function CheckoutPage() {
  const { db } = useApp();
  const me = useUser("/checkout");
  if (!me) return null;
  return <CheckoutForm userId={me.id} addresses={db.addresses.filter((a) => a.user_id === me.id)} phone={me.phone} />;
}
