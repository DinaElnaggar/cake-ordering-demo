"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Listens for new orders and refreshes the list, so the demo shows orders arriving live.
export default function LiveOrders() {
  const router = useRouter();
  const [toast, setToast] = useState<number | null>(null);
  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    // Realtime must carry the admin's token, otherwise RLS hides every order from it.
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled || !data.session) return;
      supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel("orders-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
          if (payload.eventType === "INSERT") {
            setToast((payload.new as { number: number }).number);
            setTimeout(() => setToast(null), 6000);
          }
          router.refresh();
        })
        .subscribe();
    });
    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);
  if (!toast) return null;
  return (
    <div role="status" className="fixed bottom-6 end-6 z-50 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-lg">
      🔔 New order #{toast} just arrived
    </div>
  );
}
