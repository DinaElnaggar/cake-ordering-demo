import { BASE } from "@/lib/store";

// Plain GET form: checked rows (linked via form="print-form") become ?print=id&print=id.
// rel="opener" lets the new tab inherit this tab's login (it is per tab).
export default function PrintSelected() {
  return (
    <form id="print-form" action={`${BASE}/admin/orders/print/`} target="_blank" rel="opener" className="ms-auto">
      <button className="btn-outline btn-sm">🖨️ Print selected for warehouse</button>
    </form>
  );
}
