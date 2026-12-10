-- MyFarm initial schema: products, harvest batches, customers, orders.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('vegetables', 'fruits', 'grains', 'dairy', 'others')),
  description text,
  organic_note text,
  price_paise integer not null check (price_paise >= 0),
  unit text not null default 'kg',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.harvest_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  expected_harvest_date date not null,
  quantity_available numeric(10, 2) not null check (quantity_available >= 0),
  quantity_booked numeric(10, 2) not null default 0 check (quantity_booked >= 0),
  delivery_window_start date not null,
  delivery_window_end date not null,
  created_at timestamptz not null default now(),
  check (quantity_booked <= quantity_available),
  check (delivery_window_end >= delivery_window_start)
);

create table public.customers (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  phone text not null unique,
  created_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  line1 text not null,
  line2 text,
  city text not null,
  pincode text not null,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  address_id uuid not null references public.addresses (id),
  delivery_window_start date not null,
  delivery_window_end date not null,
  payment_method text not null check (payment_method in ('cod', 'online')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'refunded')),
  status text not null default 'booked'
    check (status in ('booked', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled')),
  total_paise integer not null check (total_paise >= 0),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  harvest_batch_id uuid not null references public.harvest_batches (id),
  quantity numeric(10, 2) not null check (quantity > 0),
  price_paise integer not null check (price_paise >= 0)
);

create table public.settings (
  id boolean primary key default true check (id),
  delivery_pincodes text[] not null default '{}',
  delivery_charge_paise integer not null default 0,
  minimum_order_paise integer not null default 0
);

-- Row level security: the catalog is public; customers only see their own data.
alter table public.products enable row level security;
alter table public.harvest_batches enable row level security;
alter table public.customers enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;

create policy "Anyone can view active products" on public.products
  for select using (is_active);

create policy "Anyone can view harvest batches" on public.harvest_batches
  for select using (true);

create policy "Anyone can view settings" on public.settings
  for select using (true);

create policy "Customers view own profile" on public.customers
  for select using (auth.uid() = id);

create policy "Customers view own addresses" on public.addresses
  for select using (auth.uid() = customer_id);

create policy "Customers view own orders" on public.orders
  for select using (auth.uid() = customer_id);

create policy "Customers view own order items" on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
  );
