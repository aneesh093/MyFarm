-- Sample data for local testing. Replace with real products later.

insert into public.settings (id, delivery_pincodes, delivery_charge_paise, minimum_order_paise)
values (true, '{}', 0, 0)
on conflict (id) do update set delivery_pincodes = excluded.delivery_pincodes,
  delivery_charge_paise = excluded.delivery_charge_paise, minimum_order_paise = excluded.minimum_order_paise;

with p as (
  insert into public.products (name, category, description, organic_note, price_paise, unit)
  values
    ('Tomatoes', 'vegetables', 'Ripe country tomatoes.', 'Grown with cow dung compost, no chemical sprays.', 6000, 'kg'),
    ('Bananas (Nendran)', 'fruits', 'Kerala Nendran bananas.', 'No ripening chemicals.', 8000, 'kg'),
    ('Brown rice', 'grains', 'Hand-pounded brown rice.', 'Grown without chemical fertilisers.', 12000, 'kg'),
    ('Fresh spinach', 'vegetables', 'Tender spinach leaves.', 'Watered from our own well.', 4000, 'bunch')
  returning id, name
)
insert into public.harvest_batches
  (product_id, expected_harvest_date, quantity_available, delivery_window_start, delivery_window_end)
select id,
       current_date + 10,
       case name when 'Brown rice' then 100 when 'Fresh spinach' then 30 else 50 end,
       current_date + 12,
       current_date + 15
from p;

-- Local admin login for testing: admin@myfarm.local / myfarm-admin
-- Local only. Never use this password on the live site.
do $$
declare
  admin_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated',
    'admin@myfarm.local', extensions.crypt('myfarm-admin', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), admin_id, admin_id::text,
    jsonb_build_object('sub', admin_id::text, 'email', 'admin@myfarm.local', 'email_verified', true),
    'email', now(), now(), now()
  );

  insert into public.admins (user_id) values (admin_id);
end $$;
