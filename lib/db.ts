// The demo's whole "backend": plain data plus the ordering rules. It lives in each visitor's browser (see store.ts).
// Every function edits the db it is given and throws a readable Error when a rule is broken.
export type Role = "customer" | "owner" | "staff";
export type Status = "received" | "confirmed" | "preparing" | "out" | "delivered" | "cancelled";
export type PayMethod = "cod" | "card";
export type PayStatus = "unpaid" | "paid" | "failed";

export type Profile = {
  id: string; email: string | null; full_name: string; phone: string; role: Role; created_at: string;
  pending?: boolean; business?: string; whatsapp?: string; consent_at?: string | null; // wholesale accounts wait for approval before they can order
  password?: { salt: string; hash: string }; // missing on the demo accounts: they log in with the buttons
};
export type Address = { id: string; user_id: string; label: string; address: string; city: string; phone: string };
export type Category = { id: number; name_en: string; name_ar: string; sort: number; text_en?: string; text_ar?: string };
export type Size = { id: number; label_en: string; label_ar: string; price: number; units: number }; // units: pieces in this option
export type Product = {
  id: number; category_id: number | null; name_en: string; name_ar: string; desc_en: string; desc_ar: string;
  image_url: string; is_hidden: boolean; stock: number; sizes: Size[]; // stock counts units (cartons in the sample data)
  flavor_en?: string; flavor_ar?: string; shelf_en?: string; shelf_ar?: string; storage_en?: string; storage_ar?: string;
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

export const MAX_CARTONS = 500;
export const MIN_ORDER = 3000; // EGP; sample value until the business sets its own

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
  if (user.pending) throw new Error("Your account is still under review");
  if (!o.items.length) throw new Error("Your cart is empty");
  if (!(o.date >= addDays(1) && o.date <= addDays(60))) throw new Error("Delivery date must be between tomorrow and 60 days ahead");
  if (!o.address.trim() || !o.phone.trim()) throw new Error("Address and phone are required");

  // Price always comes from the catalogue, never from the cart.
  const items = o.items.map(({ size_id, qty, cake_text }): OrderItem => {
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_CARTONS) throw new Error("Invalid quantity");
    const p = db.products.find((x) => !x.is_hidden && x.sizes.some((s) => s.id === size_id));
    if (!p) throw new Error("A product in your cart is no longer available");
    const s = p.sizes.find((x) => x.id === size_id)!;
    if (p.stock < qty * s.units) throw new Error(`Not enough stock for ${p.name_en} (only ${p.stock} left)`);
    p.stock -= qty * s.units;
    return {
      id: nextId(db), product_id: p.id, name_en: p.name_en, name_ar: p.name_ar, size_en: s.label_en, size_ar: s.label_ar,
      unit_price: s.price, qty, units: s.units, cake_text: cake_text.trim().slice(0, 60),
    };
  });
  const total = items.reduce((n, i) => n + i.unit_price * i.qty, 0);
  if (total < MIN_ORDER) throw new Error(`The minimum order is ${MIN_ORDER} EGP`);
  const order: Order = {
    id: crypto.randomUUID(), number: ++db.lastOrderNumber, user_id: userId, status: "received",
    payment_method: o.method, payment_status: "unpaid", delivery_date: o.date, time_slot: o.slot,
    address: o.address.trim(), phone: o.phone.trim(), notes: o.notes.trim(), total, created_at: new Date().toISOString(), items,
  };
  db.orders.push(order);

  mail(db, user.phone, "Order submitted",
    `We received wholesale order no. ${order.number} from ${user.business || user.full_name}. The order is under review.`, order.id);
  return order.id;
}

// WhatsApp texts from the offer. "Being prepared" has no message.
const STATUS_TEXT: Partial<Record<Status, [string, string]>> = {
  confirmed: ["Order confirmed", "has been confirmed. You can review the details in your account."],
  out: ["Out for delivery", "is out for delivery to your registered business address."],
  delivered: ["Delivered", "has been delivered. Thank you for dealing with Mazaq."],
  cancelled: ["Order cancelled", "was cancelled. Details are in your account."],
};

// Changes status or payment, restocks on cancel, and messages the trader.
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
  const phone = db.profiles.find((p) => p.id === o.user_id)?.phone;
  const text = STATUS_TEXT[o.status];
  if (phone && text && o.status !== old.status) mail(db, phone, text[0], `Your order no. ${o.number} ${text[1]}`, id);
}

export function contactMessage(db: Db, m: { name: string; phone: string; text: string }) {
  mail(db, "office@mazaq.demo", `Website message from ${m.name}`, `${m.text}\n\n${m.name}, ${m.phone}`, "");
}

// ---------- sample data ----------
// Mazaq is an invented brand; prices, pack counts and stock are samples.
export const photo = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75`;

const COOL = ["Cool and dry", "مكان بارد وجاف"], FROZEN = ["Frozen", "مجمد"];
const M6 = ["6 to 9 months", "من 6 إلى 9 أشهر"], M9 = ["9 to 12 months", "من 9 إلى 12 شهراً"], M12 = ["12 months", "12 شهراً"];

// [category, name, description, flavor, shelf life, storage, photo, packs per carton, pieces per pack, carton price, stock], text as [en, ar]
type Row = [number, string[], string[], string[], string[], string[], string, number, number, number, number];
const PRODUCTS: Row[] = [
  [1, ["Chocolate swiss roll", "سويس رول شوكولاتة"], ["Chocolate sponge rolled around white cream.", "كيك شوكولاتة ملفوف بكريمة بيضاء."], ["Chocolate and cream", "شوكولاتة وكريمة"], M6, COOL, "1772469425825-b1b5309760d4", 12, 6, 540, 240],
  [1, ["Vanilla swiss roll", "سويس رول فانيليا"], ["Light vanilla sponge with a caramel filling.", "كيك فانيليا خفيف بحشوة الكراميل."], ["Vanilla and caramel", "فانيليا وكراميل"], M6, COOL, "1760136874870-701b323169ed", 12, 6, 540, 180],
  [1, ["Pound cake", "باوند كيك"], ["A whole plain loaf, ready to slice.", "قالب كيك سادة كامل جاهز للتقطيع."], ["Vanilla", "فانيليا"], M6, COOL, "1605466237764-3d8d802c8a8d", 12, 1, 660, 90],
  [1, ["Glazed donuts", "دونتس مغطاة"], ["Ring donuts with chocolate glaze and sprinkles.", "دونتس بطبقة شوكولاتة وحبيبات ملونة."], ["Chocolate", "شوكولاتة"], M6, COOL, "1551024601-bec78aea704b", 8, 6, 620, 120],
  [2, ["Cinnamon rolls", "لفائف القرفة"], ["Soft rolls with cinnamon and a sugar glaze.", "لفائف طرية بالقرفة وطبقة سكر."], ["Cinnamon", "قرفة"], M6, COOL, "1694632288834-17d86b340745", 10, 6, 580, 150],
  [2, ["Jam puff rolls", "بف بالمربى"], ["Flaky pastry filled with fruit jam.", "عجينة مورقة محشوة بمربى الفاكهة."], ["Strawberry", "فراولة"], M6, COOL, "1608582037152-adefa9decb70", 12, 12, 490, 200],
  [2, ["Apricot puff", "بف بالمشمش"], ["Open puff pastry baked with apricot halves.", "عجينة مورقة مفتوحة مخبوزة بالمشمش."], ["Apricot", "مشمش"], M6, COOL, "1778489926852-b14c57bab23a", 12, 6, 520, 0],
  [3, ["Salted potato chips", "شيبس بالملح"], ["Thin potato chips with sea salt.", "شرائح بطاطس رقيقة بملح البحر."], ["Salt", "ملح"], M9, COOL, "1613919113640-25732ec5e61f", 24, 1, 264, 400],
  [3, ["Ridged potato chips", "شيبس مموج"], ["Thick ridged chips with a paprika seasoning.", "شرائح سميكة مموجة بنكهة البابريكا."], ["Paprika", "بابريكا"], M9, COOL, "1783332488482-8df54e4fc24c", 24, 1, 288, 320],
  [3, ["Butter popcorn", "فشار بالزبدة"], ["Ready-to-eat popcorn with butter.", "فشار جاهز بالزبدة."], ["Butter", "زبدة"], M9, COOL, "1691480213129-106b2c7d1ee8", 24, 1, 240, 260],
  [4, ["Mango cone", "كونو مانجو"], ["Mango ice cream in a crisp wafer cone.", "آيس كريم مانجو في بسكويت مقرمش."], ["Mango", "مانجو"], M12, FROZEN, "1782149461714-0b033e08c15f", 1, 24, 360, 140],
  [4, ["Strawberry ice bars", "آيس بار فراولة"], ["Fruit ice on a stick, made with strawberries.", "مثلجات فاكهة على عصا بالفراولة."], ["Strawberry", "فراولة"], M12, FROZEN, "1677513633949-6148b9c6702b", 1, 30, 300, 160],
  [4, ["Chocolate ice cream", "آيس كريم شوكولاتة"], ["Milk ice cream with dark cocoa, in tubs.", "آيس كريم حليب بالكاكاو الداكن في علب."], ["Chocolate", "شوكولاتة"], M12, FROZEN, "1562790879-dfde82829db0", 6, 1, 510, 75],
  [5, ["Vegetable sambousek", "سمبوسك خضار"], ["Folded by hand and frozen, ready to fry.", "مطوية يدوياً ومجمدة، جاهزة للقلي."], ["Vegetables", "خضار"], M12, FROZEN, "1601050690597-df0568f70950", 10, 20, 700, 110],
  [5, ["Cheese sambousek", "سمبوسك جبنة"], ["Thin pastry filled with white cheese, frozen.", "عجينة رقيقة بالجبنة البيضاء، مجمدة."], ["White cheese", "جبنة بيضاء"], M12, FROZEN, "1786174045067-d5bb503aa362", 10, 20, 760, 130],
  [6, ["Cola", "كولا"], ["Sparkling cola in 330 ml cans.", "مشروب كولا غازي في علب 330 مل."], ["Cola", "كولا"], M12, COOL, "1629654613528-5d0a2e4166de", 4, 6, 330, 380],
  [6, ["Orange soda", "صودا برتقال"], ["Sparkling orange drink in 330 ml cans.", "مشروب برتقال غازي في علب 330 مل."], ["Orange", "برتقال"], M12, COOL, "1641659735894-45046caad624", 4, 6, 330, 350],
  [7, ["White marshmallows", "مارشميلو أبيض"], ["Plain soft marshmallows for snacking or baking.", "مارشميلو طري سادة للأكل أو الخبز."], ["Vanilla", "فانيليا"], M6, COOL, "1518646455738-c17d10184f5e", 24, 1, 430, 210],
  [7, ["Marshmallow twists", "مارشميلو ملفوف"], ["Striped fruit marshmallows.", "مارشميلو مخطط بنكهات الفاكهة."], ["Fruit", "فواكه"], M6, COOL, "1674069686288-071c6e4ef838", 24, 1, 455, 190],
  [8, ["Strawberry jelly", "جيلي فراولة"], ["Clear strawberry jelly, set and ready to eat.", "جيلي فراولة شفاف جاهز للأكل."], ["Strawberry", "فراولة"], M6, COOL, "1706470884088-7541af068270", 8, 6, 380, 170],
  [8, ["Orange jelly", "جيلي برتقال"], ["Orange jelly in single portions.", "جيلي برتقال في حصص فردية."], ["Orange", "برتقال"], M6, COOL, "1697345964530-032f1713dedb", 8, 6, 380, 165],
  [8, ["Chocolate pudding", "بودنغ شوكولاتة"], ["Smooth chocolate pudding in cups.", "بودنغ شوكولاتة ناعم في أكواب."], ["Chocolate", "شوكولاتة"], M6, COOL, "1673551494277-92204546b504", 8, 6, 420, 4],
];

const cartonLabel = (packs: number, pieces: number) => {
  const ar = (n: number, few: string, many: string) => `${n} ${n >= 3 && n <= 10 ? few : many}`;
  const ps = ar(pieces, "قطع", "قطعة"), pk = ar(packs, "عبوات", "عبوة");
  if (packs === 1) return { label_en: `${pieces} pieces per carton`, label_ar: `${ps} في الكرتونة` };
  if (pieces === 1) return { label_en: `${packs} packs per carton`, label_ar: `${pk} في الكرتونة` };
  return { label_en: `${packs} packs of ${pieces} per carton`, label_ar: `${pk} في الكرتونة، بكل عبوة ${ps}` };
};

const CATEGORIES: [string, string, string, string][] = [
  ["Cake", "كيك", "Swiss rolls, loaves and donuts.", "سويس رول وقوالب كيك ودونتس."],
  ["Bakery", "مخبوزات", "Filled puff pastry and sweet rolls.", "عجينة مورقة محشوة ولفائف حلوة."],
  ["Chips", "شيبس", "Potato chips and popcorn.", "شيبس البطاطس والفشار."],
  ["Ice cream", "آيس كريم", "Cones, bars and tubs.", "كونو وآيس بار وعلب."],
  ["Frozen pastry", "معجنات مجمدة", "Sambousek, ready to fry.", "سمبوسك جاهز للقلي."],
  ["Soft drinks", "مشروبات غازية", "Cola and orange in cans.", "كولا وبرتقال في علب."],
  ["Marshmallow", "مارشميلو", "Plain and fruit marshmallows.", "مارشميلو سادة وبالفاكهة."],
  ["Jelly and pudding", "جيلي وبودنغ", "Single portions, ready to eat.", "حصص فردية جاهزة للأكل."],
];

export function seed(): Db {
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * 86400000).toISOString();
  const db: Db = {
    lastId: 1000, lastOrderNumber: 1000, outbox: [], orders: [],
    profiles: [
      { id: "customer", email: "trader@mazaq.demo", full_name: "Sara Ahmed", business: "El Nozha Trading", whatsapp: "01000000000", phone: "01000000000", role: "customer", created_at: ago(30) },
      { id: "owner", email: "owner@mazaq.demo", full_name: "Shop Owner", phone: "01100000000", role: "owner", created_at: ago(30) },
      { id: "staff", email: "staff@mazaq.demo", full_name: "Order Staff", phone: "01200000000", role: "staff", created_at: ago(30) },
    ],
    addresses: [{ id: "home", user_id: "customer", label: "Store", address: "12 El Nozha St", city: "Cairo", phone: "01000000000" }],
    categories: CATEGORIES.map(([name_en, name_ar, text_en, text_ar], i) => ({ id: i + 1, name_en, name_ar, text_en, text_ar, sort: i + 1 })),
    products: PRODUCTS.map(([category_id, name, desc, flavor, shelf, storage, image, packs, pieces, price, stock], i) => ({
      id: i + 1, category_id, name_en: name[0], name_ar: name[1], desc_en: desc[0], desc_ar: desc[1],
      flavor_en: flavor[0], flavor_ar: flavor[1], shelf_en: shelf[0], shelf_ar: shelf[1], storage_en: storage[0], storage_ar: storage[1],
      image_url: photo(image), is_hidden: false, stock,
      sizes: [{
        id: (i + 1) * 10, price, units: 1,
...cartonLabel(packs, pieces),
      }],
    })),
  };

  // Two existing orders so My orders and the dashboard are not empty.
  const order = (id: string, status: Status, payment_status: PayStatus, day: number, placed: number, notes: string, lines: [number, number][]): Order => {
    const items = lines.map(([product, qty]): OrderItem => {
      const p = db.products[product - 1], s = p.sizes[0];
      return { id: nextId(db), product_id: p.id, name_en: p.name_en, name_ar: p.name_ar, size_en: s.label_en, size_ar: s.label_ar, unit_price: s.price, qty, units: s.units, cake_text: "" };
    });
    return {
      id, number: ++db.lastOrderNumber, user_id: "customer", status, payment_method: "cod", payment_status, delivery_date: addDays(day), time_slot: "10:00-13:00",
      address: "12 El Nozha St, Cairo", phone: "01000000000", notes, total: items.reduce((n, i) => n + i.unit_price * i.qty, 0), created_at: ago(placed), items,
    };
  };
  db.orders = [
    order("sample-1", "delivered", "paid", -5, 7, "", [[1, 6], [8, 10], [16, 8]]),
    order("sample-2", "preparing", "unpaid", 1, 1, "Please call before arriving", [[11, 5], [14, 4]]),
  ];
  return db;
}
