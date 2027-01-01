// Self-check of the ordering rules:  npm test
import assert from "node:assert/strict";
import { addDays, placeOrder, seed, updateOrder } from "../lib/db.ts";

const order = (items, extra) => ({ items, method: "cod", date: addDays(2), slot: "16:00-19:00", address: "Test St", phone: "0100", notes: "", ...extra });
const db = seed();
const [roll] = db.products;
const line = (size_id, qty) => ({ size_id, qty, cake_text: "" });

const id = placeOrder(db, "customer", order([{ ...line(roll.sizes[0].id, 10), price: 1 }]));
const placed = db.orders.find((o) => o.id === id);
assert.equal(placed.total, 5400, "total uses the catalogue price, not the cart's");
assert.equal(placed.number, 1003);
assert.equal(roll.stock, 230, "placing an order reduces stock");
assert.equal(db.outbox.length, 1, "the trader gets a WhatsApp confirmation");

updateOrder(db, id, { status: "out" });
assert.equal(db.outbox.at(-1).subject, "Out for delivery");
updateOrder(db, id, { status: "cancelled" });
assert.equal(roll.stock, 240, "cancelling restocks");
assert.throws(() => updateOrder(db, id, { status: "received" }), /reopened/);

// An option can use more than one stock unit.
roll.sizes.push({ id: 9999, label_en: "Pallet", label_ar: "", price: 20000, units: 40 });
const pallets = placeOrder(db, "customer", order([line(9999, 2)]));
assert.equal(roll.stock, 160, "2 pallets of 40 use 80 cartons");
updateOrder(db, pallets, { status: "cancelled" });
assert.equal(roll.stock, 240, "cancelling restocks every unit");

const rejects = (items, error, user = "customer", extra) => assert.throws(() => placeOrder(seed(), user, order(items, extra)), error);
rejects([line(10, 200), line(10, 200)], /Not enough stock/);
rejects([line(10, 501)], /Invalid quantity/);
rejects([line(10, 1.5)], /Invalid quantity/);
assert.ok(placeOrder(seed(), "customer", order([line(10, 1)])), "one carton is enough to order");
rejects([line(10, 10)], /Delivery date/, "customer", { date: addDays(0) });
rejects([line(10, 10)], /sign in/, "nobody");

const waiting = seed();
waiting.profiles[0].pending = true;
assert.throws(() => placeOrder(waiting, "customer", order([line(10, 10)])), /under review/);
console.log("✓ ordering rules OK");
