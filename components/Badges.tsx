import type { Dict } from "@/lib/dict";

// Only what needs action gets the color: a new order, or cash still to collect.
const State = ({ label, act }: { label: string; act: boolean }) => <span className={act ? "font-semibold text-brand" : ""}>{label}</span>;

export const StatusBadge = ({ s, t }: { s: string; t: Dict }) => <State label={t.st[s as keyof Dict["st"]]} act={s === "received"} />;
export const PayBadge = ({ s, t }: { s: string; t: Dict }) => <State label={t.ps[s as keyof Dict["ps"]]} act={s !== "paid"} />;
