// The demo's whole "backend": plain data plus the ordering rules. It lives in each visitor's browser (see store.ts).
// Every function edits the db it is given and throws a readable Error when a rule is broken.
export type Role = "customer" | "owner" | "staff";
export type Status = "received" | "confirmed" | "preparing" | "delivered" | "cancelled";
export type PayMethod = "cod" | "card";
export type PayStatus = "unpaid" | "paid" | "failed";

export type Profile = {
  id: string; email: string | null; full_name: string; phone: string; role: Role; created_at: string;
  password?: { salt: string; hash: string }; // missing on the demo accounts: they log in with the buttons
};
export type Address = { id: string; user_id: string; label: string; address: string; city: string; phone: string };
export type Category = { id: number; name_en: string; name_ar: string; sort: number };
export type Size = { id: number; label_en: string; label_ar: string; price: number; units: number }; // units: pieces in this option
export type Product = {
  id: number; category_id: number | null; name_en: string; name_ar: string; desc_en: string; desc_ar: string;
  image_url: string; is_hidden: boolean; stock: number; sizes: Size[]; // stock counts pieces
};
export type OrderItem = {
  id: number; product_id: number; name_en: string; name_ar: string; size_en: string; size_ar: string;
  unit_price: number; qty: number; units: number; cake_text: string;
};
export type Order = {
  id: string; number: number; user_id: string; status: Status; payment_method: PayMethod; payment_status: PayStatus;
  delivery_date: string; time_slot: string; address: string; phone: string; notes: string; total: number; created_at: string;
  items: OrderItem[];
};
export type Email = { id: number; to_email: string; subject: string; body: string; order_id: string; created_at: string };
export type Db = {
  profiles: Profile[]; addresses: Address[]; categories: Category[]; products: Product[]; orders: Order[]; outbox: Email[];
  lastId: number; lastOrderNumber: number;
};

export const nextId = (db: Db) => ++db.lastId;

const isoDate = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const addDays = (n: number) => isoDate(new Date(Date.now() + n * 86400000));

function mail(db: Db, to_email: string, subject: string, body: string, order_id: string) {
  db.outbox.push({ id: nextId(db), to_email, subject, body, order_id, created_at: new Date().toISOString() });
}

export type NewOrder = {
  items: { size_id: number; qty: number; cake_text: string }[];
  method: PayMethod; date: string; slot: string; address: string; phone: string; notes: string;
};

export function placeOrder(db: Db, userId: string, o: NewOrder): string {
  const user = db.profiles.find((p) => p.id === userId);
  if (!user) throw new Error("Please sign in first");
  if (!o.items.length) throw new Error("Your cart is empty");
  if (!(o.date >= addDays(1) && o.date <= addDays(60))) throw new Error("Delivery date must be between tomorrow and 60 days ahead");
  if (!o.address.trim() || !o.phone.trim()) throw new Error("Address and phone are required");

  // Price always comes from the catalogue, never from the cart.
  const items = o.items.map(({ size_id, qty, cake_text }): OrderItem => {
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("Invalid quantity");
    const p = db.products.find((x) => !x.is_hidden && x.sizes.some((s) => s.id === size_id));
    if (!p) throw new Error("A cake in your cart is no longer available");
    const s = p.sizes.find((x) => x.id === size_id)!;
    if (p.stock < qty * s.units) throw new Error(`Not enough stock for ${p.name_en} (only ${p.stock} pieces left)`);
    p.stock -= qty * s.units;
    return {
      id: nextId(db), product_id: p.id, name_en: p.name_en, name_ar: p.name_ar, size_en: s.label_en, size_ar: s.label_ar,
      unit_price: s.price, qty, units: s.units, cake_text: cake_text.trim().slice(0, 60),
    };
  });
  const total = items.reduce((n, i) => n + i.unit_price * i.qty, 0);
  const order: Order = {
    id: crypto.randomUUID(), number: ++db.lastOrderNumber, user_id: userId, status: "received",
    payment_method: o.method, payment_status: "unpaid", delivery_date: o.date, time_slot: o.slot,
    address: o.address.trim(), phone: o.phone.trim(), notes: o.notes.trim(), total, created_at: new Date().toISOString(), items,
  };
  db.orders.push(order);

  const lines = items.map((i) => `- ${i.qty} x ${i.name_en} (${i.size_en}) = ${i.unit_price * i.qty} EGP\n`).join("");
  if (user.email)
    mail(db, user.email, `Order #${order.number} received`,
      `Hello,\n\nThank you for your order #${order.number}.\n\n${lines}\nTotal: ${total} EGP\nPayment: ${o.method === "cod" ? "Cash on delivery" : "Card"}\nDelivery: ${o.date}, ${o.slot}\nAddress: ${order.address}\n\nWe will email you when the status changes.\n\nSweet Layers`, order.id);
  mail(db, "orders@sweetlayers.demo", `New order #${order.number} (${total} EGP)`,
    `A new order was placed.\n\nCustomer: ${user.email ?? user.phone}\n${lines}\nTotal: ${total} EGP\nPayment: ${o.method}\nDelivery: ${o.date}, ${o.slot}\n\nOpen the admin dashboard to review it.`, order.id);
  return order.id;
}

const STATUS_LABEL: Record<Status, string> = {
  received: "Received", confirmed: "Confirmed", preparing: "Sent for preparation", delivered: "Delivered", cancelled: "Cancelled",
};

// Changes status or payment, restocks on cancel, and emails the customer.
export function updateOrder(db: Db, id: string, change: { status?: Status; payment_status?: PayStatus }) {
  const o = db.orders.find((x) => x.id === id);
  if (!o) throw new Error("Order not found");
  const old = { ...o };
  Object.assign(o, change);
  if (old.status === "cancelled" && o.status !== "cancelled") throw new Error("A cancelled order cannot be reopened");
  if (o.status === "cancelled" && old.status !== "cancelled")
    for (const i of o.items) {
      const p = db.products.find((x) => x.id === i.product_id);
      if (p) p.stock += i.qty * i.units;
    }
  const email = db.profiles.find((p) => p.id === o.user_id)?.email;
  if (!email) return; // phone-only customers get no emails
  if (o.status !== old.status)
    mail(db, email, `Order #${o.number}: ${STATUS_LABEL[o.status]}`,
      `Hello,\n\nYour order #${o.number} status is now: ${STATUS_LABEL[o.status]}.\n\nSweet Layers`, id);
  if (o.payment_status !== old.payment_status && o.payment_status !== "unpaid")
    mail(db, email, `Order #${o.number}: payment ${o.payment_status === "paid" ? "received" : "failed"}`,
      o.payment_status === "paid"
        ? `Hello,\n\nWe received your payment of ${o.total} EGP for order #${o.number}.\n\nSweet Layers`
        : `Hello,\n\nThe card payment for order #${o.number} did not go through. You can try again from your orders page.\n\nSweet Layers`, id);
}

// ---------- sample data ----------
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=900`;

// [category, name_en, name_ar, desc_en, desc_ar, photo, stock]
const CAKES: [number, string, string, string, string, string, number][] = [
  [2, "Chocolate Fudge Cake", "كيكة شوكولاتة فادج", "Rich chocolate sponge layered with dark fudge ganache.", "كيكة شوكولاتة غنية بطبقات من جاناش الفادج الداكن.", "1578985545062-69928b1d9587", 25],
  [2, "Chocolate Ombre Cake", "كيكة أومبريه بالشوكولاتة", "Chocolate sponge with ombre buttercream, from milk to dark chocolate.", "كيكة شوكولاتة مع كريمة زبدة متدرجة من الحليب إلى الداكنة.", "1586985289688-ca3cf47d3e6e", 25],
  [3, "Strawberry Cream Cake", "كيكة الفراولة بالكريمة", "Vanilla sponge, fresh cream and strawberries.", "كيكة فانيليا مع كريمة طازجة وفراولة.", "1565958011703-44f9829ba187", 25],
  [1, "Celebration Vanilla Cake", "كيكة الاحتفال بالفانيليا", "Classic vanilla cake, perfect for birthdays. Add your own message.", "كيكة فانيليا كلاسيكية مثالية لأعياد الميلاد. أضف رسالتك الخاصة.", "1464349095431-e9a21285b5f3", 25],
  [2, "Lotus Caramel Cake", "كيكة اللوتس بالكراميل", "Caramel sponge with Lotus biscuit cream.", "كيكة كراميل مع كريمة بسكويت اللوتس.", "1571115177098-24ec42ed204d", 25],
  [4, "Strawberry Trifle Cups", "أكواب ترايفل الفراولة", "Cream, sponge and fresh strawberries in individual cups.", "كريمة وكيك وفراولة طازجة في أكواب فردية.", "1488477181946-6428a0291777", 60],
  [1, "Pink Drip Funfetti Cake", "كيكة الفانفتي الوردية", "Sprinkle-filled vanilla layers with a pink drip and fresh berries.", "طبقات فانيليا بالحلوى الملونة مع صوص وردي وتوت طازج.", "1621303837174-89787a7d4729", 25],
  [3, "Berry Cream Cake", "كيكة الكريمة بالتوت", "White cream cake crowned with strawberries and blueberries.", "كيكة كريمة بيضاء مزينة بالفراولة والتوت الأزرق.", "1535141192574-5d4897c12636", 0],
  [4, "Cupcakes", "كب كيك", "Assorted cupcakes with buttercream swirls. Buy one or a box.", "تشكيلة كب كيك مع كريمة الزبدة. اشترِ قطعة أو علبة.", "1614707267537-b85aaf00c4b7", 60],
  [2, "Black Forest Cake", "كيكة بلاك فورست", "Chocolate layers with cream and cherries.", "طبقات شوكولاتة مع كريمة وكرز.", "1606890737304-57a1ca8a5b62", 3],
];

export function seed(): Db {
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * 86400000).toISOString();
  const db: Db = {
    lastId: 1000, lastOrderNumber: 1000, outbox: [], orders: [], products: [],
    profiles: [
      { id: "customer", email: "customer@sweetlayers.demo", full_name: "Sara Ahmed", phone: "01000000000", role: "customer", created_at: ago(30) },
      { id: "owner", email: "owner@sweetlayers.demo", full_name: "Shop Owner", phone: "01100000000", role: "owner", created_at: ago(30) },
      { id: "staff", email: "staff@sweetlayers.demo", full_name: "Order Staff", phone: "01200000000", role: "staff", created_at: ago(30) },
    ],
    addresses: [{ id: "home", user_id: "customer", label: "Home", address: "12 El Nozha St, Apt 4", city: "Cairo", phone: "01000000000" }],
    categories: [
      { id: 1, name_en: "Birthday Cakes", name_ar: "كيكات أعياد الميلاد", sort: 1 },
      { id: 2, name_en: "Chocolate", name_ar: "شوكولاتة", sort: 2 },
      { id: 3, name_en: "Fruit & Cheesecakes", name_ar: "فواكه وتشيز كيك", sort: 3 },
      { id: 4, name_en: "Cupcakes & Treats", name_ar: "كب كيك وحلويات صغيرة", sort: 4 },
    ],
  };
  db.products = CAKES.map(([category_id, name_en, name_ar, desc_en, desc_ar, image, stock], i) => {
    const extra = category_id === 2 ? 50 : 0;
    const options: [string, string, number, number][] = category_id === 4
      ? [["Single piece", "قطعة واحدة", 45, 1], ["Box of 6", "علبة 6 قطع", 240, 6], ["Box of 12", "علبة 12 قطعة", 450, 12]]
      : [["Small (6 people)", "صغير (6 أشخاص)", 450 + extra, 1], ["Medium (12 people)", "وسط (12 شخص)", 750 + extra, 1], ["Large (20 people)", "كبير (20 شخص)", 1100 + extra, 1]];
    return {
      id: i + 1, category_id, name_en, name_ar, desc_en, desc_ar, image_url: photo(image), is_hidden: false, stock,
      sizes: options.map(([label_en, label_ar, price, units], j) => ({ id: (i + 1) * 10 + j, label_en, label_ar, price, units })),
    };
  });

  // Two existing orders so the dashboard is not empty.
  const item = (name: string, option: number, cake_text = ""): OrderItem => {
    const p = db.products.find((x) => x.name_en === name)!;
    const s = p.sizes[option];
    return { id: nextId(db), product_id: p.id, name_en: p.name_en, name_ar: p.name_ar, size_en: s.label_en, size_ar: s.label_ar, unit_price: s.price, qty: 1, units: s.units, cake_text };
  };
  const base = { user_id: "customer", address: "12 El Nozha St, Apt 4, Cairo", phone: "01000000000" };
  db.orders = [
    { ...base, id: "sample-1", number: ++db.lastOrderNumber, status: "delivered", payment_method: "card", payment_status: "paid", delivery_date: addDays(-5), time_slot: "16:00-19:00", notes: "", total: 800, created_at: ago(7), items: [item("Chocolate Ombre Cake", 1, "Happy Birthday Sara")] },
    { ...base, id: "sample-2", number: ++db.lastOrderNumber, status: "preparing", payment_method: "cod", payment_status: "unpaid", delivery_date: addDays(1), time_slot: "13:00-16:00", notes: "Please call before arriving", total: 1040, created_at: ago(1), items: [item("Chocolate Fudge Cake", 1), item("Cupcakes", 1)] },
  ];
  return db;
}
