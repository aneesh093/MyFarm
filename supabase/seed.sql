-- Sample data for local testing. Replace with real products later.

insert into public.settings (delivery_pincodes, delivery_charge_paise, minimum_order_paise)
values ('{}', 0, 0);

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
