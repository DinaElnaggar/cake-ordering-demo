-- Sweet Layers demo: run this whole file once in Supabase > SQL Editor.
-- Safe to re-run: it drops and recreates everything in `public` that it owns.

drop table if exists outbox, order_items, orders, product_sizes, products, categories, addresses, profiles cascade;
drop type if exists user_role, order_status, pay_method, pay_status cascade;
drop trigger if exists on_auth_user_created on auth.users;

create type user_role as enum ('customer', 'owner', 'staff');
create type order_status as enum ('received', 'confirmed', 'preparing', 'delivered', 'cancelled');
create type pay_method as enum ('cod', 'card');
create type pay_status as enum ('unpaid', 'paid', 'failed');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, -- null when the customer signed up with a phone number only
  full_name text,
  phone text,
  role user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create unique index profiles_phone_key on profiles (phone);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  label text,
  address text not null check (length(trim(address)) > 0),
  city text not null check (length(trim(city)) > 0),
  phone text not null check (length(trim(phone)) > 0),
  created_at timestamptz not null default now()
);

create table categories (
  id serial primary key,
  name_en text not null,
  name_ar text not null,
  sort int not null default 0
);

create table products (
  id serial primary key,
  category_id int references categories on delete set null,
  name_en text not null,
  name_ar text not null,
  desc_en text,
  desc_ar text,
  image_url text,
  is_hidden boolean not null default false,
  stock int not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table product_sizes (
  id serial primary key,
  product_id int not null references products on delete cascade,
  label_en text not null,
  label_ar text not null,
  price numeric(10, 2) not null check (price >= 0),
  units int not null default 1 check (units between 1 and 500), -- pieces in this option: 1 = single, 12 = pack of 12
  sort int not null default 0
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  number serial unique,
  user_id uuid not null references profiles on delete cascade,
  status order_status not null default 'received',
  payment_method pay_method not null,
  payment_status pay_status not null default 'unpaid',
  delivery_date date not null,
  time_slot text not null,
  address text not null,
  phone text not null,
  notes text,
  total numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table order_items (
  id serial primary key,
  order_id uuid not null references orders on delete cascade,
  product_id int references products on delete set null,
  name_en text not null,
  name_ar text not null,
  size_en text not null,
  size_ar text not null,
  unit_price numeric(10, 2) not null,
  qty int not null check (qty between 1 and 20),
  units int not null default 1, -- pieces per item, copied from the option so cancelling restocks correctly
  cake_text text
);

create table outbox (
  id serial primary key,
  to_email text not null,
  subject text not null,
  body text not null,
  order_id uuid references orders on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- helpers ----------
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('owner', 'staff'));
$$;

create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'owner');
$$;

-- Phone-only sign-ups get a placeholder login email (see lib/accounts.ts); it is not a real inbox.
create or replace function nullif_placeholder(p_email text) returns text
language sql immutable as $$
  select case when p_email like '%@phone.sweetlayers.app' then null else p_email end;
$$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, phone)
  values (new.id, nullif_placeholder(new.email), new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'phone');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- On a re-run, restore profiles for accounts that already exist.
insert into profiles (id, email, full_name, phone)
select id, nullif_placeholder(email), raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'phone' from auth.users
on conflict (id) do nothing;

-- ---------- row level security ----------
alter table profiles enable row level security;
alter table addresses enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table product_sizes enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table outbox enable row level security;

create policy "own or admin read" on profiles for select using (id = auth.uid() or is_admin());
create policy "own update" on profiles for update using (id = auth.uid());
-- Customers may only edit name/phone; roles are changed by the owner via the server (service role).
revoke update on profiles from anon, authenticated;
grant update (full_name, phone) on profiles to authenticated;

create policy "own addresses" on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin reads addresses" on addresses for select using (is_admin());

create policy "public read" on categories for select using (true);
create policy "owner writes" on categories for all using (is_owner()) with check (is_owner());

create policy "public read visible" on products for select using (not is_hidden or is_admin());
create policy "owner writes" on products for all using (is_owner()) with check (is_owner());

create policy "public read" on product_sizes for select using (true);
create policy "owner writes" on product_sizes for all using (is_owner()) with check (is_owner());

-- Orders are created only through place_order(); admins change status/payment only.
create policy "own or admin read" on orders for select using (user_id = auth.uid() or is_admin());
create policy "admin update" on orders for update using (is_admin());
revoke insert, update, delete on orders from anon, authenticated;
grant update (status, payment_status) on orders to authenticated;

create policy "read with order" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin())));
revoke insert, update, delete on order_items from anon, authenticated;

create policy "admin or recipient read" on outbox for select
  using (is_admin() or to_email = (select email from profiles where id = auth.uid()));
revoke insert, update, delete on outbox from anon, authenticated;

-- ---------- ordering ----------
create or replace function place_order(
  p_items jsonb, p_method pay_method, p_date date, p_slot text,
  p_address text, p_phone text, p_notes text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_order orders;
  v_total numeric := 0;
  v_item jsonb;
  v_qty int;
  s record;
  v_lines text := '';
  v_email text := (select email from profiles where id = auth.uid());
  v_phone text := (select phone from profiles where id = auth.uid());
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Too many items'; end if;
  if p_date is null or p_date < current_date + 1 or p_date > current_date + 60 then
    raise exception 'Delivery date must be between tomorrow and 60 days ahead';
  end if;
  if p_slot not in ('10:00-13:00', '13:00-16:00', '16:00-19:00', '19:00-22:00') then raise exception 'Invalid time slot'; end if;
  if coalesce(trim(p_address), '') = '' or coalesce(trim(p_phone), '') = '' then raise exception 'Address and phone are required'; end if;

  insert into orders (user_id, payment_method, delivery_date, time_slot, address, phone, notes)
  values (auth.uid(), p_method, p_date, p_slot, left(trim(p_address), 300), left(trim(p_phone), 30), left(nullif(trim(p_notes), ''), 500))
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity'; end if;

    -- Price always comes from the database, never from the browser.
    select ps.price, ps.label_en, ps.label_ar, ps.units, p.id as pid, p.name_en, p.name_ar, p.stock into s
    from product_sizes ps join products p on p.id = ps.product_id
    where ps.id = (v_item ->> 'size_id')::int and not p.is_hidden;
    if not found then raise exception 'A cake in your cart is no longer available'; end if;
    -- Row-locking update, so two buyers can't take the last cake at the same time.
    -- Stock counts pieces: a pack of 12 uses 12.
    update products set stock = stock - v_qty * s.units where id = s.pid and stock >= v_qty * s.units;
    if not found then raise exception 'Not enough stock for % (only % pieces left)', s.name_en, s.stock; end if;

    insert into order_items (order_id, product_id, name_en, name_ar, size_en, size_ar, unit_price, qty, units, cake_text)
    values (v_order.id, s.pid, s.name_en, s.name_ar, s.label_en, s.label_ar, s.price, v_qty, s.units,
            left(nullif(trim(v_item ->> 'cake_text'), ''), 60));
    v_total := v_total + s.price * v_qty;
    v_lines := v_lines || format(E'- %s x %s (%s) = %s EGP\n', v_qty, s.name_en, s.label_en, s.price * v_qty);
  end loop;

  update orders set total = v_total where id = v_order.id;

  insert into outbox (to_email, subject, body, order_id)
  select v_email,
   format('Order #%s received', v_order.number),
   format(E'Hello,\n\nThank you for your order #%s.\n\n%s\nTotal: %s EGP\nPayment: %s\nDelivery: %s, %s\nAddress: %s\n\nWe will email you when the status changes.\n\nSweet Layers',
          v_order.number, v_lines, v_total,
          case p_method when 'cod' then 'Cash on delivery' else 'Card' end,
          p_date, p_slot, v_order.address),
   v_order.id
  where v_email is not null; -- phone-only customers get no emails

  insert into outbox (to_email, subject, body, order_id) values
  ('orders@sweetlayers.demo',
   format('New order #%s (%s EGP)', v_order.number, v_total),
   format(E'A new order was placed.\n\nCustomer: %s\n%s\nTotal: %s EGP\nPayment: %s\nDelivery: %s, %s\n\nOpen the admin dashboard to review it.',
          coalesce(v_email, v_phone), v_lines, v_total, p_method, p_date, p_slot),
   v_order.id);

  return v_order.id;
end $$;

-- Stands in for the payment gateway webhook in this demo.
create or replace function simulate_payment(p_order uuid, p_success boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orders set payment_status = case when p_success then 'paid'::pay_status else 'failed'::pay_status end
  where id = p_order and user_id = auth.uid() and payment_method = 'card' and payment_status <> 'paid';
  if not found then raise exception 'This order cannot be paid'; end if;
end $$;

create or replace function order_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_email text; v_label text;
begin
  select email into v_email from profiles where id = new.user_id;
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'A cancelled order cannot be reopened';
  end if;
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update products p set stock = p.stock + x.q
    from (select product_id, sum(qty * units) q from order_items where order_id = new.id and product_id is not null group by product_id) x
    where p.id = x.product_id;
  end if;
  if v_email is null then return new; end if;
  if new.status is distinct from old.status then
    v_label := case new.status when 'received' then 'Received' when 'confirmed' then 'Confirmed'
      when 'preparing' then 'Sent for preparation' when 'delivered' then 'Delivered' else 'Cancelled' end;
    insert into outbox (to_email, subject, body, order_id) values (v_email,
      format('Order #%s: %s', new.number, v_label),
      format(E'Hello,\n\nYour order #%s status is now: %s.\n\nSweet Layers', new.number, v_label),
      new.id);
  end if;
  if new.payment_status is distinct from old.payment_status and new.payment_status <> 'unpaid' then
    insert into outbox (to_email, subject, body, order_id) values (v_email,
      format('Order #%s: payment %s', new.number, case new.payment_status when 'paid' then 'received' else 'failed' end),
      case new.payment_status when 'paid'
        then format(E'Hello,\n\nWe received your payment of %s EGP for order #%s.\n\nSweet Layers', new.total, new.number)
        else format(E'Hello,\n\nThe card payment for order #%s did not go through. You can try again from your orders page.\n\nSweet Layers', new.number) end,
      new.id);
  end if;
  return new;
end $$;

create trigger trg_order_changed after update on orders
for each row execute function order_changed();

-- ---------- demo data ----------
create or replace function reset_demo() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_cust uuid;
  c1 int; c2 int; c3 int; c4 int;
  o uuid;
begin
  if not (is_owner() or coalesce(auth.jwt() ->> 'role', '') = 'service_role' or session_user in ('postgres', 'supabase_admin')) then
    raise exception 'Only the owner can reset the demo';
  end if;

  -- Remove visitors' accounts; keep the three @sweetlayers.demo accounts.
  delete from auth.users where email not like '%@sweetlayers.demo';
  delete from orders where true;
  delete from outbox where true;
  delete from addresses where true;
  delete from products where true;
  delete from categories where true;
  perform setval(pg_get_serial_sequence('orders', 'number'), 1000);
  update profiles set role = 'owner' where email = 'owner@sweetlayers.demo';
  update profiles set role = 'staff' where email = 'staff@sweetlayers.demo';

  insert into categories (name_en, name_ar, sort) values ('Birthday Cakes', 'كيكات أعياد الميلاد', 1) returning id into c1;
  insert into categories (name_en, name_ar, sort) values ('Chocolate', 'شوكولاتة', 2) returning id into c2;
  insert into categories (name_en, name_ar, sort) values ('Fruit & Cheesecakes', 'فواكه وتشيز كيك', 3) returning id into c3;
  insert into categories (name_en, name_ar, sort) values ('Cupcakes & Treats', 'كب كيك وحلويات صغيرة', 4) returning id into c4;

  with p as (
    insert into products (category_id, name_en, name_ar, desc_en, desc_ar, image_url, stock) values
    (c2, 'Chocolate Fudge Cake', 'كيكة شوكولاتة فادج', 'Rich chocolate sponge layered with dark fudge ganache.', 'كيكة شوكولاتة غنية بطبقات من جاناش الفادج الداكن.', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900', 25),
    (c2, 'Chocolate Ombre Cake', 'كيكة أومبريه بالشوكولاتة', 'Chocolate sponge with ombre buttercream, from milk to dark chocolate.', 'كيكة شوكولاتة مع كريمة زبدة متدرجة من الحليب إلى الداكنة.', 'https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?w=900', 25),
    (c3, 'Strawberry Cream Cake', 'كيكة الفراولة بالكريمة', 'Vanilla sponge, fresh cream and strawberries.', 'كيكة فانيليا مع كريمة طازجة وفراولة.', 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=900', 25),
    (c1, 'Celebration Vanilla Cake', 'كيكة الاحتفال بالفانيليا', 'Classic vanilla cake, perfect for birthdays. Add your own message.', 'كيكة فانيليا كلاسيكية مثالية لأعياد الميلاد. أضف رسالتك الخاصة.', 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=900', 25),
    (c2, 'Lotus Caramel Cake', 'كيكة اللوتس بالكراميل', 'Caramel sponge with Lotus biscuit cream.', 'كيكة كراميل مع كريمة بسكويت اللوتس.', 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=900', 25),
    (c4, 'Strawberry Trifle Cups', 'أكواب ترايفل الفراولة', 'Cream, sponge and fresh strawberries in individual cups.', 'كريمة وكيك وفراولة طازجة في أكواب فردية.', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900', 25),
    (c1, 'Pink Drip Funfetti Cake', 'كيكة الفانفتي الوردية', 'Sprinkle-filled vanilla layers with a pink drip and fresh berries.', 'طبقات فانيليا بالحلوى الملونة مع صوص وردي وتوت طازج.', 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=900', 25),
    (c3, 'Berry Cream Cake', 'كيكة الكريمة بالتوت', 'White cream cake crowned with strawberries and blueberries.', 'كيكة كريمة بيضاء مزينة بالفراولة والتوت الأزرق.', 'https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=900', 0),
    (c4, 'Cupcakes', 'كب كيك', 'Assorted cupcakes with buttercream swirls. Buy one or a box.', 'تشكيلة كب كيك مع كريمة الزبدة. اشترِ قطعة أو علبة.', 'https://images.unsplash.com/photo-1614707267537-b85aaf00c4b7?w=900', 25),
    (c2, 'Black Forest Cake', 'كيكة بلاك فورست', 'Chocolate layers with cream and cherries.', 'طبقات شوكولاتة مع كريمة وكرز.', 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=900', 25)
    returning id, category_id
  )
  insert into product_sizes (product_id, label_en, label_ar, price, units, sort)
  select p.id, s.label_en, s.label_ar, s.price + case when p.category_id = c2 then 50 else 0 end, 1, s.sort
  from p cross join lateral (values
    ('Small (6 people)', 'صغير (6 أشخاص)', 450::numeric, 1),
    ('Medium (12 people)', 'وسط (12 شخص)', 750::numeric, 2),
    ('Large (20 people)', 'كبير (20 شخص)', 1100::numeric, 3)) s(label_en, label_ar, price, sort)
  where p.category_id <> c4
  union all
  select p.id, s.label_en, s.label_ar, s.price, s.units, s.sort
  from p cross join lateral (values
    ('Single piece', 'قطعة واحدة', 45::numeric, 1, 1),
    ('Box of 6', 'علبة 6 قطع', 240::numeric, 6, 2),
    ('Box of 12', 'علبة 12 قطعة', 450::numeric, 12, 3)) s(label_en, label_ar, price, units, sort)
  where p.category_id = c4;

  update products set stock = 60 where category_id = c4; -- treats: stock counts single pieces
  update products set stock = 3 where name_en = 'Black Forest Cake'; -- shows the "only 3 left" label

  -- A few existing orders for the demo customer so the dashboard is not empty.
  select id into v_cust from profiles where email = 'customer@sweetlayers.demo';
  if v_cust is not null then
    insert into addresses (user_id, label, address, city, phone)
    values (v_cust, 'Home', '12 El Nozha St, Apt 4', 'Cairo', '01000000000');

    insert into orders (user_id, status, payment_method, payment_status, delivery_date, time_slot, address, phone, notes, total, created_at)
    values (v_cust, 'delivered', 'card', 'paid', current_date - 5, '16:00-19:00', '12 El Nozha St, Apt 4, Cairo', '01000000000', null, 800, now() - interval '7 days')
    returning id into o;
    insert into order_items (order_id, product_id, name_en, name_ar, size_en, size_ar, unit_price, qty, cake_text)
    select o, p.id, p.name_en, p.name_ar, 'Medium (12 people)', 'وسط (12 شخص)', 800, 1, 'Happy Birthday Sara'
    from products p where p.name_en = 'Chocolate Ombre Cake';

    insert into orders (user_id, status, payment_method, payment_status, delivery_date, time_slot, address, phone, notes, total, created_at)
    values (v_cust, 'preparing', 'cod', 'unpaid', current_date + 1, '13:00-16:00', '12 El Nozha St, Apt 4, Cairo', '01000000000', 'Please call before arriving', 1040, now() - interval '1 day')
    returning id into o;
    insert into order_items (order_id, product_id, name_en, name_ar, size_en, size_ar, unit_price, qty, units, cake_text)
    select o, p.id, p.name_en, p.name_ar, 'Medium (12 people)', 'وسط (12 شخص)', 800, 1, 1, null
    from products p where p.name_en = 'Chocolate Fudge Cake'
    union all
    select o, p.id, p.name_en, p.name_ar, 'Box of 6', 'علبة 6 قطع', 240, 1, 6, null
    from products p where p.name_en = 'Cupcakes';
  end if;
end $$;

revoke execute on function reset_demo() from public, anon;
grant execute on function reset_demo() to authenticated, service_role;

-- ---------- storage & realtime ----------
insert into storage.buckets (id, name, public) values ('products', 'products', true)
on conflict (id) do nothing;
drop policy if exists "owner uploads product photos" on storage.objects;
create policy "owner uploads product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and is_owner());

do $$ begin
  alter publication supabase_realtime add table orders;
exception when duplicate_object then null;
end $$;

-- ---------- API access ----------
-- Newer Supabase projects don't grant table access to the API roles automatically.
-- These grants open the door; the RLS policies above decide which rows each user sees.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on categories, products, product_sizes to anon;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on addresses, categories, products, product_sizes to authenticated;
grant usage on all sequences in schema public to authenticated;
grant update (full_name, phone) on profiles to authenticated;
grant update (status, payment_status) on orders to authenticated;
grant execute on function is_admin(), is_owner(), place_order(jsonb, pay_method, date, text, text, text, text),
  simulate_payment(uuid, boolean), reset_demo() to authenticated;
grant execute on function is_admin(), is_owner() to anon;

select reset_demo();
