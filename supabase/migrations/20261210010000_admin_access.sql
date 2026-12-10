-- Farm owner (admin) access: who is an admin, and what admins may change.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- True when the signed-in user is a farm admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

create policy "Admins can see the admin list" on public.admins
  for select using (public.is_admin());

-- Products: admins see hidden products too, and can add, edit and delete.
create policy "Admins view all products" on public.products
  for select using (public.is_admin());
create policy "Admins add products" on public.products
  for insert with check (public.is_admin());
create policy "Admins edit products" on public.products
  for update using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete products" on public.products
  for delete using (public.is_admin());

-- Harvest batches.
create policy "Admins add harvest batches" on public.harvest_batches
  for insert with check (public.is_admin());
create policy "Admins edit harvest batches" on public.harvest_batches
  for update using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete harvest batches" on public.harvest_batches
  for delete using (public.is_admin());

-- Settings.
create policy "Admins edit settings" on public.settings
  for update using (public.is_admin()) with check (public.is_admin());

-- Product photos: a public bucket anyone can view; only admins can upload or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Admins upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "Admins update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
create policy "Admins delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
