import { requireAdmin } from "@/lib/admin";
import PrintButton from "./PrintButton";

// Warehouse hand-off sheet: one page per order, printed or saved as PDF from the browser.
export default async function PrintSheet({ searchParams }: PageProps<"/admin/orders/print">) {
  const { print } = await searchParams;
  const ids = ([] as string[]).concat(print ?? []);
  const { supabase } = await requireAdmin();
  const { data: orders } = ids.length
    ? await supabase.from("orders").select("*, order_items(*), profiles(full_name, email)").in("id", ids).order("number")
    : { data: [] };

  return (
    <div className="bg-white">
      <div className="no-print mb-6 flex items-center gap-3 rounded-xl bg-amber-50 p-4">
        <span>{orders?.length ?? 0} order sheet(s). Use <b>Save as PDF</b> in the print dialog to send to the warehouse.</span>
        <PrintButton />
      </div>
      {!orders?.length && <p>Select orders on the orders page first.</p>}
      {orders?.map((o) => (
        <section key={o.id} className="mx-auto mb-10 max-w-3xl break-after-page border border-stone-300 p-8 text-sm">
          <div className="flex items-start justify-between border-b-2 border-ink pb-3">
            <div>
              <div className="text-2xl font-bold">Sweet Layers</div>
              <div>Warehouse order sheet</div>
            </div>
            <div className="text-end">
              <div className="text-2xl font-bold">#{o.number}</div>
              <div>Printed {new Date().toLocaleDateString("en-GB")}</div>
            </div>
          </div>
          <div className="my-4 grid grid-cols-2 gap-4">
            <div>
              <b>Deliver to</b><br />{o.profiles?.full_name || o.profiles?.email}<br />{o.address}<br />Tel: {o.phone}
            </div>
            <div>
              <b>Delivery</b><br />{o.delivery_date}, {o.time_slot}<br />
              <b>Payment</b><br />{o.payment_status === "paid" ? `Paid (${o.payment_method === "cod" ? "cash" : "card"}): nothing to collect` : o.payment_method === "cod" ? `Cash on delivery: collect ${Number(o.total).toLocaleString()} EGP` : `Card (${o.payment_status})`}
            </div>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b border-stone-400 text-start"><th className="py-1 text-start">Qty</th><th className="py-1 text-start">Item</th><th className="py-1 text-start">Size</th><th className="py-1 text-start">Text on cake</th><th className="py-1 text-start">✓</th></tr></thead>
            <tbody>
              {o.order_items.map((i: Record<string, string | number>) => (
                <tr key={i.id} className="border-b border-stone-200">
                  <td className="py-2 text-lg font-bold">{i.qty}</td>
                  <td className="py-2">{i.name_en}</td>
                  <td className="py-2">{i.size_en}</td>
                  <td className="py-2 font-semibold">{i.cake_text || "—"}</td>
                  <td className="py-2">☐</td>
                </tr>
              ))}
            </tbody>
          </table>
          {o.notes && <p className="mt-4"><b>Notes:</b> {o.notes}</p>}
          <div className="mt-10 grid grid-cols-2 gap-8 text-stone-500">
            <div className="border-t border-stone-400 pt-1">Prepared by</div>
            <div className="border-t border-stone-400 pt-1">Driver signature</div>
          </div>
        </section>
      ))}
    </div>
  );
}
