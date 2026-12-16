-- Make sure the single settings row exists on every database (the live one has no seed data).
insert into public.settings (id, delivery_pincodes, delivery_charge_paise, minimum_order_paise)
values (true, '{}', 0, 0)
on conflict (id) do nothing;
