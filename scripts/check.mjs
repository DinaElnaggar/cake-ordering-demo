// Self-check of the ordering rules:  npm test
import assert from "node:assert/strict";
import { addDays, placeOrder, seed, updateOrder } from "../lib/db.ts";

const order = (items, extra) => ({ items, method: "cod", date: addDays(2), slot: "16:00-19:00", address: "Test St", phone: "0100", notes: "", ...extra });
const db = seed();
const cake = db.products[0];
const treat = db.products.find((p) => p.name_en === "Cupcakes");

const id = placeOrder(db, "customer", order([{ size_id: cake.sizes[0].id, qty: 3, cake_text: "hi", price: 1 }]));
const placed = db.orders.find((o) => o.id === id);
assert.equal(placed.total, 1500, "total uses the catalogue price, not the cart's");
assert.equal(placed.number, 1003);
assert.equal(cake.stock, 22, "placing an order reduces stock");
assert.equal(db.outbox.length, 2, "customer confirmation + shop alert");

placeOrder(db, "customer", order([{ size_id: treat.sizes[1].id, qty: 2, cake_text: "" }]));
assert.equal(treat.stock, 48, "2 x Box of 6 uses 12 pieces");
assert.throws(() => placeOrder(db, "customer", order([{ size_id: cake.sizes[0].id, qty: 20, cake_text: "" }, { size_id: cake.sizes[0].id, qty: 20, cake_text: "" }])), /Not enough stock/);
assert.throws(() => placeOrder(seed(), "customer", order([{ size_id: 10, qty: 1, cake_text: "" }], { date: addDays(0) })), /Delivery date/);
assert.throws(() => placeOrder(seed(), "nobody", order([{ size_id: 10, qty: 1, cake_text: "" }])), /sign in/);

const fresh = seed();
const c = placeOrder(fresh, "customer", order([{ size_id: treat.sizes[1].id, qty: 2, cake_text: "" }]));
updateOrder(fresh, c, { status: "cancelled" });
assert.equal(fresh.products.find((p) => p.id === treat.id).stock, 60, "cancelling restocks every piece");
assert.throws(() => updateOrder(fresh, c, { status: "received" }), /reopened/);
console.log("✓ ordering rules OK");
