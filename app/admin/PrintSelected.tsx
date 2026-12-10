// Plain GET form: checked rows (linked via form="print-form") become ?print=id&print=id.
export default function PrintSelected() {
  return (
    <form id="print-form" action="/admin/orders/print" target="_blank" className="ms-auto">
      <button className="btn-outline btn-sm">🖨️ Print selected for warehouse</button>
    </form>
  );
}
