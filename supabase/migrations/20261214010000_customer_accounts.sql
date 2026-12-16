-- Customer accounts: sign in with mobile number + OTP.
-- Every phone sign-up gets a customer profile; checkout now requires signing in,
-- orders are linked to the customer, and their addresses are saved for next time.

alter table public.customers alter column phone drop not null;
alter table public.addresses add column name text;

-- Store numbers as 10 digits (Supabase keeps them as 91XXXXXXXXXX).
create or replace function public.national_phone(p text)
returns text
language sql
immutable
as $$
  select case
    when p is null then null
    when regexp_replace(p, '[^0-9]', '', 'g') ~ '^91[0-9]{10}$' then substr(regexp_replace(p, '[^0-9]', '', 'g'), 3)
    else regexp_replace(p, '[^0-9]', '', 'g')
  end;
$$;

-- Create a customer profile whenever someone signs up with a phone number.
create or replace function public.handle_new_phone_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.phone is not null and new.phone <> '' then
    insert into public.customers (id, phone)
    values (new.id, public.national_phone(new.phone))
    on conflict (id) do update set phone = excluded.phone;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_phone
  after insert or update of phone on auth.users
  for each row execute function public.handle_new_phone_user();

-- Customers manage their own profile and addresses.
create policy "Customers update own profile" on public.customers
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Customers add own addresses" on public.addresses
  for insert with check (auth.uid() = customer_id);
create policy "Customers edit own addresses" on public.addresses
  for update using (auth.uid() = customer_id) with check (auth.uid() = customer_id);
create policy "Customers delete own addresses" on public.addresses
  for delete using (auth.uid() = customer_id);
create policy "Admins view customers" on public.customers
  for select using (public.is_admin());

-- Placing an order now needs a signed-in customer. The verified phone number is used,
-- and the delivery address is saved to their account if it's new.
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
  v_customer public.customers;
  v_settings public.settings;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_item jsonb;
  v_batch record;
  v_qty numeric;
  v_subtotal integer := 0;
  v_window_start date;
  v_window_end date;
  v_order_id uuid;
  v_address_id uuid;
begin
  select * into v_customer from public.customers where id = auth.uid();
  if not found then raise exception 'Please sign in with your mobile number to place an order.'; end if;

  if coalesce(trim(p_name), '') = '' then raise exception 'Please enter your name.'; end if;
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

  -- Remember the name and address for next time.
  update public.customers set name = trim(p_name) where id = v_customer.id;
  select id into v_address_id from public.addresses
   where customer_id = v_customer.id
     and lower(line1) = lower(trim(p_address_line1))
     and coalesce(lower(line2), '') = lower(trim(coalesce(p_address_line2, '')))
     and lower(city) = lower(trim(p_city))
     and pincode = p_pincode
   limit 1;
  if v_address_id is null then
    insert into public.addresses (customer_id, name, line1, line2, city, pincode)
    values (v_customer.id, trim(p_name), trim(p_address_line1), nullif(trim(coalesce(p_address_line2, '')), ''), trim(p_city), p_pincode)
    returning id into v_address_id;
  end if;

  insert into public.orders (
    customer_id, address_id, customer_name, customer_phone, address_line1, address_line2, city, pincode, notes,
    delivery_window_start, delivery_window_end, payment_method, total_paise
  ) values (
    v_customer.id, v_address_id, trim(p_name), v_customer.phone, trim(p_address_line1),
    nullif(trim(coalesce(p_address_line2, '')), ''), trim(p_city), p_pincode, nullif(trim(coalesce(p_notes, '')), ''),
    v_today, v_today, 'cod', 0
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::numeric;
    if v_qty is null or v_qty <= 0 then raise exception 'Please choose a quantity for every item.'; end if;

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

-- The signed-in customer's orders, newest first, with items.
create or replace function public.get_my_orders()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(public.get_order(o.id) order by o.created_at desc), '[]'::jsonb)
  from public.orders o
  where o.customer_id = auth.uid();
$$;

revoke execute on function public.place_order(text, text, text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, text, text, text, text, jsonb) to authenticated;
grant execute on function public.get_my_orders() to authenticated;
