-- Stage 3: guest pre-booking with pay on delivery.
-- Customers book without an account: their name, phone and address are stored on the order.
-- The order's id (a long random value) works as the private link to view or cancel it.

alter table public.orders
  alter column customer_id drop not null,
  alter column address_id drop not null,
  add column order_number bigint generated always as identity (start with 1001) unique,
  add column customer_name text,
  add column customer_phone text,
  add column address_line1 text,
  add column address_line2 text,
  add column city text,
  add column pincode text,
  add column notes text,
  add column subtotal_paise integer not null default 0,
  add column delivery_charge_paise integer not null default 0,
  add column updated_at timestamptz not null default now();

create index orders_status_window_idx on public.orders (status, delivery_window_start);

-- Admins see and manage every order.
create policy "Admins view all orders" on public.orders
  for select using (public.is_admin());
create policy "Admins view all order items" on public.order_items
  for select using (public.is_admin());

-- Place a pre-booking. Checks stock and delivery area, works out the total from current prices,
-- and reserves the quantity, all in one step so two customers can't book the same last kilo.
create or replace function public.place_order(
  p_name text,
  p_phone text,
  p_address_line1 text,
  p_address_line2 text,
  p_city text,
  p_pincode text,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings public.settings;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_item jsonb;
  v_batch record;
  v_qty numeric;
  v_subtotal integer := 0;
  v_window_start date;
  v_window_end date;
  v_order_id uuid;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if coalesce(trim(p_name), '') = '' then raise exception 'Please enter your name.'; end if;
  if length(v_phone) = 12 and v_phone like '91%' then v_phone := substr(v_phone, 3); end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Please enter a valid 10-digit mobile number.'; end if;
  if coalesce(trim(p_address_line1), '') = '' or coalesce(trim(p_city), '') = '' then
    raise exception 'Please enter your delivery address.';
  end if;
  if coalesce(p_pincode, '') !~ '^[1-9][0-9]{5}$' then raise exception 'Please enter a valid 6-digit PIN code.'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many items in one order.'; end if;

  select * into v_settings from public.settings limit 1;
  if v_settings.delivery_pincodes is not null and cardinality(v_settings.delivery_pincodes) > 0
     and not (p_pincode = any (v_settings.delivery_pincodes)) then
    raise exception 'Sorry, we don''t deliver to PIN code % yet.', p_pincode;
  end if;

  insert into public.orders (
    customer_name, customer_phone, address_line1, address_line2, city, pincode, notes,
    delivery_window_start, delivery_window_end, payment_method, total_paise
  ) values (
    trim(p_name), v_phone, trim(p_address_line1), nullif(trim(coalesce(p_address_line2, '')), ''),
    trim(p_city), p_pincode, nullif(trim(coalesce(p_notes, '')), ''),
    v_today, v_today, 'cod', 0
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::numeric;
    if v_qty is null or v_qty <= 0 then raise exception 'Please choose a quantity for every item.'; end if;

    -- Lock the batch row so concurrent bookings queue up instead of overselling.
    select b.*, p.name as product_name, p.price_paise, p.unit, p.is_active
      into v_batch
      from public.harvest_batches b
      join public.products p on p.id = b.product_id
     where b.id = (v_item ->> 'batch_id')::uuid
       for update of b;

    if not found or not v_batch.is_active then
      raise exception 'One of the items in your cart is no longer available.';
    end if;
    if v_batch.delivery_window_end < v_today then
      raise exception 'The harvest for % has closed. Please remove it from your cart.', v_batch.product_name;
    end if;
    if v_batch.quantity_booked + v_qty > v_batch.quantity_available then
      raise exception 'Only % % of % is left.',
        trim(to_char(v_batch.quantity_available - v_batch.quantity_booked, 'FM999990.##')),
        v_batch.unit, v_batch.product_name;
    end if;

    update public.harvest_batches set quantity_booked = quantity_booked + v_qty where id = v_batch.id;

    insert into public.order_items (order_id, harvest_batch_id, quantity, price_paise)
    values (v_order_id, v_batch.id, v_qty, v_batch.price_paise);

    v_subtotal := v_subtotal + round(v_qty * v_batch.price_paise)::integer;
    -- Everything arrives together, once the last item's harvest is ready.
    v_window_start := greatest(coalesce(v_window_start, v_batch.delivery_window_start), v_batch.delivery_window_start);
    v_window_end := greatest(coalesce(v_window_end, v_batch.delivery_window_end), v_batch.delivery_window_end);
  end loop;

  if v_subtotal < coalesce(v_settings.minimum_order_paise, 0) then
    raise exception 'The minimum order is ₹%.', (v_settings.minimum_order_paise / 100);
  end if;

  update public.orders
     set subtotal_paise = v_subtotal,
         delivery_charge_paise = coalesce(v_settings.delivery_charge_paise, 0),
         total_paise = v_subtotal + coalesce(v_settings.delivery_charge_paise, 0),
         delivery_window_start = v_window_start,
         delivery_window_end = v_window_end
   where id = v_order_id;

  return v_order_id;
end;
$$;

-- Read one order by its private id (the link the customer gets).
create or replace function public.get_order(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'customer_name', o.customer_name,
    'customer_phone', o.customer_phone,
    'address_line1', o.address_line1,
    'address_line2', o.address_line2,
    'city', o.city,
    'pincode', o.pincode,
    'notes', o.notes,
    'delivery_window_start', o.delivery_window_start,
    'delivery_window_end', o.delivery_window_end,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'status', o.status,
    'subtotal_paise', o.subtotal_paise,
    'delivery_charge_paise', o.delivery_charge_paise,
    'total_paise', o.total_paise,
    'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'product_id', p.id,
        'product_name', p.name,
        'image_url', p.image_url,
        'unit', p.unit,
        'quantity', i.quantity,
        'price_paise', i.price_paise
      ) order by p.name)
      from public.order_items i
      join public.harvest_batches b on b.id = i.harvest_batch_id
      join public.products p on p.id = b.product_id
      where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_id;
$$;

-- Return reserved quantity to the harvest batches when an order is cancelled.
create or replace function public.release_order_stock(p_order_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.harvest_batches b
     set quantity_booked = greatest(0, b.quantity_booked - i.quantity)
    from public.order_items i
   where i.order_id = p_order_id and i.harvest_batch_id = b.id;
$$;
revoke execute on function public.release_order_stock(uuid) from public, anon, authenticated;

-- Customer cancels their own order (anyone with the private link) before it is packed.
create or replace function public.cancel_order(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  select status into v_status from public.orders where id = p_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_status not in ('booked', 'confirmed') then
    raise exception 'This order is already % and can no longer be cancelled.', replace(v_status, '_', ' ');
  end if;
  perform public.release_order_stock(p_id);
  update public.orders
     set status = 'cancelled',
         payment_status = case when payment_status = 'paid' then 'refunded' else payment_status end,
         updated_at = now()
   where id = p_id;
end;
$$;

-- Admin changes an order's status or marks it paid.
create or replace function public.admin_update_order(p_id uuid, p_status text, p_payment_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not public.is_admin() then raise exception 'Only farm admins can update orders.'; end if;
  select status into v_old from public.orders where id = p_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_old = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'A cancelled order can''t be reopened. Ask the customer to book again.';
  end if;
  if p_status = 'cancelled' and v_old <> 'cancelled' then
    perform public.release_order_stock(p_id);
  end if;
  update public.orders
     set status = coalesce(p_status, status),
         payment_status = coalesce(p_payment_status, payment_status),
         updated_at = now()
   where id = p_id;
end;
$$;

grant execute on function public.place_order(text, text, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_order(uuid) to anon, authenticated;
grant execute on function public.cancel_order(uuid) to anon, authenticated;
grant execute on function public.admin_update_order(uuid, text, text) to authenticated;
