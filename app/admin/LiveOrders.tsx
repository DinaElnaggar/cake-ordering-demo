"use client";
import { useEffect, useState } from "react";
import { getSnapshot, subscribe } from "@/lib/store";

// Announces new orders, including ones placed in another tab or window of this browser.
export default function LiveOrders() {
  const [toast, setToast] = useState<number | null>(null);
  useEffect(() => {
    let last = getSnapshot().db.lastOrderNumber;
    let timer: ReturnType<typeof setTimeout>;
    const stop = subscribe(() => {
      const now = getSnapshot().db.lastOrderNumber;
      if (now > last) {
        setToast(now);
        clearTimeout(timer);
        timer = setTimeout(() => setToast(null), 6000);
      }
      last = now;
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);
  if (!toast) return null;
  return (
    <div role="status" className="fixed bottom-6 end-6 z-50 rounded-lg bg-brand px-6 py-4 font-medium text-white">
      New order {toast} just arrived
    </div>
  );
}
