"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ProductToggles({ id, hidden }: { id: number; hidden: boolean }) {
  const router = useRouter();
  async function set(change: Record<string, boolean>) {
    const { error } = await createClient().from("products").update(change).eq("id", id);
    if (error) alert(error.message);
    router.refresh();
  }
  return (
    <button className="btn-outline btn-sm" onClick={() => set({ is_hidden: !hidden })}>{hidden ? "Show" : "Hide"}</button>
  );
}
