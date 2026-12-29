"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/Providers";

// Page guards: return the user, or null while redirecting. In this demo they only shape the screens; all data is the visitor's own.
export function useUser(next: string) {
  const { me } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!me) router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [me, next, router]);
  return me;
}

export function useAdmin(ownerOnly = false) {
  const me = useUser("/admin");
  const router = useRouter();
  const denied = !!me && (me.role === "customer" || (ownerOnly && me.role !== "owner"));
  useEffect(() => {
    if (denied) router.replace("/admin/denied");
  }, [denied, router]);
  return denied ? null : me;
}
