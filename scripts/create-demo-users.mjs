// Run once after schema.sql:  node --env-file=.env.local scripts/create-demo-users.mjs
// Creates the 3 demo accounts, loads sample data, then self-checks that order totals come from the database.
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: service, DEMO_PASSWORD: password } = process.env;
if (!url || !anon || !service || !password) throw new Error("Fill in .env.local first (see .env.example)");

const admin = createClient(url, service, { auth: { persistSession: false } });
const users = [
  { email: "customer@sweetlayers.demo", full_name: "Sara Ahmed", phone: "01000000000", role: "customer" },
  { email: "owner@sweetlayers.demo", full_name: "Shop Owner", phone: "01100000000", role: "owner" },
  { email: "staff@sweetlayers.demo", full_name: "Order Staff", phone: "01200000000", role: "staff" },
];

const { data: list, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listErr) throw listErr;
for (const u of users) {
  const existing = list.users.find((x) => x.email === u.email);
  const { data, error } = existing
    ? await admin.auth.admin.updateUserById(existing.id, { password })
    : await admin.auth.admin.createUser({ email: u.email, password, email_confirm: true, user_metadata: { full_name: u.full_name, phone: u.phone } });
  if (error) throw error;
  const { error: pErr } = await admin.from("profiles").update({ full_name: u.full_name, phone: u.phone, role: u.role }).eq("id", data.user.id);
  if (pErr) throw pErr;
  console.log(`✓ ${u.email} (${u.role})`);
}

const reset = async () => { const { error } = await admin.rpc("reset_demo"); if (error) throw error; };
await reset();
console.log("✓ sample data loaded");

// Self-check: a customer cannot choose their own price, and RLS blocks writing orders directly.
const customer = createClient(url, anon, { auth: { persistSession: false } });
const { error: loginErr } = await customer.auth.signInWithPassword({ email: users[0].email, password });
if (loginErr) throw loginErr;
const { data: size } = await customer.from("product_sizes").select("id, price, product_id, products!inner(stock)").eq("units", 1).gte("products.stock", 10).limit(1).single();
const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
const { data: orderId, error: orderErr } = await customer.rpc("place_order", {
  p_items: [{ size_id: size.id, qty: 3, cake_text: "test", price: 1 }],
  p_method: "cod", p_date: tomorrow, p_slot: "16:00-19:00", p_address: "Test St", p_phone: "0100", p_notes: null,
});
if (orderErr) throw orderErr;
const { data: order } = await customer.from("orders").select("total").eq("id", orderId).single();
assert.equal(Number(order.total), Number(size.price) * 3, "order total must be price x qty from the database");
const { data: after } = await customer.from("products").select("stock").eq("id", size.product_id).single();
assert.equal(after.stock, size.products.stock - 3, "placing an order must reduce stock");
const { error: tooMany } = await customer.rpc("place_order", {
  p_items: [{ size_id: size.id, qty: 20 }, { size_id: size.id, qty: 20 }],
  p_method: "cod", p_date: tomorrow, p_slot: "16:00-19:00", p_address: "Test St", p_phone: "0100", p_notes: null,
});
assert.match(tooMany?.message ?? "", /Not enough stock/, "ordering more than the stock must fail");

// A pack uses its pieces from stock: 2 x Box of 6 = 12 pieces.
const { data: pack } = await customer.from("product_sizes").select("id, product_id, products!inner(stock)").eq("units", 6).limit(1).single();
const { error: packErr } = await customer.rpc("place_order", {
  p_items: [{ size_id: pack.id, qty: 2 }],
  p_method: "cod", p_date: tomorrow, p_slot: "16:00-19:00", p_address: "Test St", p_phone: "0100", p_notes: null,
});
assert.ifError(packErr);
const { data: packAfter } = await customer.from("products").select("stock").eq("id", pack.product_id).single();
assert.equal(packAfter.stock, pack.products.stock - 12, "a pack must use its pieces from stock");
const { error: tamper } = await customer.from("orders").update({ total: 1 }).eq("id", orderId);
assert.ok(tamper, "customer must not be able to edit order totals");
const { data: mails } = await customer.from("outbox").select("subject").eq("order_id", orderId);
assert.equal(mails.length, 1, "customer sees exactly their own confirmation email");
console.log("✓ self-check passed (server-side pricing, stock, RLS, outbox)");

await reset();
console.log("Done. Demo is ready.");
