"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RoleSelect({ id, role }: { id: string; role: string }) {
  const router = useRouter();
  return (
    <select className="input w-auto" defaultValue={role} aria-label="Role" onChange={async (e) => {
      const { error } = await createClient().rpc("set_role", { p_user: id, p_role: e.target.value });
      if (error) alert(error.message);
      router.refresh();
    }}>
      <option value="customer">Customer</option>
      <option value="staff">Order staff</option>
      <option value="owner">Owner</option>
    </select>
  );
}
