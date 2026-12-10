"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ProductToggles({ id, hidden, available }: { id: number; hidden: boolean; available: boolean }) {
  const router = useRouter();
  async function set(change: Record<string, boolean>) {
    const { error } = await createClient().from("products").update(change).eq("id", id);
    if (error) alert(error.message);
    router.refresh();
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn-outline btn-sm" onClick={() => set({ is_hidden: !hidden })}>{hidden ? "👁️ Show" : "🙈 Hide"}</button>
      <button className="btn-outline btn-sm" onClick={() => set({ is_available: !available })}>{available ? "Mark sold out" : "Mark available"}</button>
    </div>
  );
}
