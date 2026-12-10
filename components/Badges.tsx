import type { Dict } from "@/lib/dict";

const STATUS_COLORS: Record<string, string> = {
  received: "bg-sky-100 text-sky-800",
  confirmed: "bg-indigo-100 text-indigo-800",
  preparing: "bg-amber-100 text-amber-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-stone-200 text-stone-700",
};
const PAY_COLORS: Record<string, string> = {
  unpaid: "bg-orange-100 text-orange-800",
  paid: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

export const StatusBadge = ({ s, t }: { s: string; t: Dict }) => (
  <span className={`badge ${STATUS_COLORS[s]}`}>{t.st[s as keyof Dict["st"]]}</span>
);
export const PayBadge = ({ s, t }: { s: string; t: Dict }) => (
  <span className={`badge ${PAY_COLORS[s]}`}>{t.ps[s as keyof Dict["ps"]]}</span>
);
