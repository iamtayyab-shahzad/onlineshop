-- 1. Shop name
update public.store_settings set store_name = 'Online Karyana';

-- 2. Map location + new name (fixes the checkout error)
-- 1. Exact delivery location (optional) -------------------------------------------------------------
--
-- On the address form the customer can tap "Send my current location": the phone's GPS position is saved
-- on the address. Every order to that address copies it, so the admin and rider get a Google Maps link.
-- Only the customer and the admin can see it (the existing address and order rules apply).

alter table public.addresses
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_accuracy_m integer;

alter table public.addresses drop constraint if exists addresses_location_valid;
alter table public.addresses drop constraint if exists addresses_location_accuracy;
alter table public.addresses
  add constraint addresses_location_valid check (
    (latitude is null and longitude is null)
    or (latitude between -90 and 90 and longitude between -180 and 180)
  ),
  add constraint addresses_location_accuracy check (
    location_accuracy_m is null or location_accuracy_m between 0 and 100000
  );

alter table public.orders
  add column if not exists delivery_lat double precision,
  add column if not exists delivery_lng double precision;

-- A new order copies the map location of the saved address it is going to (same customer, same address).
create or replace function private.copy_address_location()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.delivery_lat is null or new.delivery_lng is null then
    select a.latitude, a.longitude into new.delivery_lat, new.delivery_lng
      from public.addresses a
     where a.user_id = new.user_id
       and a.latitude is not null and a.longitude is not null
       and a.address_line = new.delivery_address
       and a.area = new.delivery_area
       and a.phone = new.delivery_phone
     order by a.updated_at desc
     limit 1;
  end if;
  return new;
end;
$$;
revoke execute on function private.copy_address_location() from public, anon, authenticated;

drop trigger if exists orders_copy_address_location on public.orders;
create trigger orders_copy_address_location
  before insert on public.orders
  for each row execute function private.copy_address_location();

-- The admin's WhatsApp order alert now includes the map location.
create or replace function public.claim_order_notification(
  p_order_id uuid, p_recipient text, p_secret text, p_force boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_claimed public.order_notifications;
  v_o public.orders;
  v_to text;
  v_payload jsonb;
begin
  if not private.notify_secret_ok(p_secret) then
    raise exception 'not_allowed';
  end if;
  if p_recipient not in ('admin', 'shop') then
    raise exception 'bad_recipient';
  end if;

  update public.order_notifications n
     set status = 'sending', claimed_at = now(), attempts = n.attempts + 1
   where n.order_id = p_order_id and n.recipient = p_recipient
     and (n.status <> 'sending' or n.claimed_at < now() - interval '2 minutes')
     and (p_force or n.status <> 'sent')
  returning * into v_claimed;
  if not found then
    return null;
  end if;

  select * into v_o from public.orders where id = p_order_id;
  if p_recipient = 'admin' then
    select admin_whatsapp into v_to from public.notification_settings where id;
    v_payload := jsonb_build_object(
      'order_number', v_o.order_number,
      'placed_at', v_o.created_at,
      'customer_name', v_o.delivery_name,
      'customer_phone', v_o.delivery_phone,
      'area', v_o.delivery_area,
      'address', v_o.delivery_address,
      'landmark', v_o.delivery_landmark,
      'lat', v_o.delivery_lat,
      'lng', v_o.delivery_lng,
      'note', v_o.customer_note,
      'payment_method', v_o.payment_method,
      'subtotal', v_o.subtotal,
      'delivery_fee', v_o.delivery_fee,
      'total', v_o.total,
      'items', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'name', oi.product_name,
                 'qty', oi.quantity,
                 'unit', coalesce(oi.unit_name, oi.unit_label),
                 'amount_requested', oi.amount_requested,
                 'unit_price', oi.unit_price,
                 'line_total', oi.line_total) order by oi.created_at, oi.id), '[]'::jsonb)
          from public.order_items oi where oi.order_id = p_order_id)
    );
  else
    select s.whatsapp_phone into v_to from public.shops s where s.is_default limit 1;
    v_payload := jsonb_build_object(
      'order_number', v_o.order_number,
      'items', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'name', oi.product_name,
                 'qty', oi.quantity,
                 'unit', coalesce(oi.unit_name, oi.unit_label),
                 'amount_requested', oi.amount_requested,
                 'supplier_unit_price', c.supplier_unit_price,
                 'supplier_line_total', c.supplier_line_total) order by oi.created_at, oi.id), '[]'::jsonb)
          from public.order_items oi
          left join public.order_item_costs c on c.order_item_id = oi.id
         where oi.order_id = p_order_id),
      'supplier_total', (
        select coalesce(sum(c.supplier_line_total), 0)
          from public.order_items oi
          join public.order_item_costs c on c.order_item_id = oi.id
         where oi.order_id = p_order_id),
      'missing_prices', (
        select count(*) from public.order_items oi
          left join public.order_item_costs c on c.order_item_id = oi.id
         where oi.order_id = p_order_id and c.order_item_id is null)
    );
  end if;
  return jsonb_build_object('to', v_to, 'payload', v_payload);
end;
$$;
revoke execute on function public.claim_order_notification(uuid, text, text, boolean) from public, anon;
grant execute on function public.claim_order_notification(uuid, text, text, boolean) to authenticated;

-- The voice / photo order alert too.
create or replace function public.claim_voice_alert(
  p_voice_id uuid, p_secret text, p_force boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_v public.voice_orders;
  v_to text;
  v_name text;
  v_phone text;
  v_addr public.addresses;
begin
  if not private.notify_secret_ok(p_secret) then
    raise exception 'not_allowed';
  end if;
  if not coalesce((select alerts_enabled from public.notification_settings where id), false) then
    return null;
  end if;

  update public.voice_orders v
     set alert_claimed_at = now()
   where v.id = p_voice_id
     and (v.alert_claimed_at is null or v.alert_claimed_at < now() - interval '2 minutes')
     and (p_force or v.alerted_at is null)
  returning * into v_v;
  if not found then
    return null;
  end if;

  select admin_whatsapp into v_to from public.notification_settings where id;
  select p.full_name, p.phone into v_name, v_phone from public.profiles p where p.id = v_v.user_id;
  select * into v_addr from public.addresses a where a.id = v_v.address_id;

  return jsonb_build_object(
    'to', v_to,
    'payload', jsonb_build_object(
      'placed_at', v_v.created_at,
      'customer_name', coalesce(nullif(v_addr.recipient_name, ''), v_name),
      'customer_phone', coalesce(nullif(v_addr.phone, ''), v_phone),
      'area', v_addr.area,
      'address', v_addr.address_line,
      'landmark', v_addr.landmark,
      'lat', v_addr.latitude,
      'lng', v_addr.longitude,
      'note', v_v.customer_note,
      'seconds', v_v.duration_seconds,
      'audio_path', v_v.audio_path,
      'photo_paths', to_jsonb(v_v.photo_paths)
    )
  );
end;
$$;
revoke execute on function public.claim_voice_alert(uuid, text, boolean) from public, anon;
grant execute on function public.claim_voice_alert(uuid, text, boolean) to authenticated;

-- 2. New shop name: Online Karyana (www.onlinekaryana.store) ------------------------------------------

alter table public.store_settings alter column store_name set default 'Online Karyana';
update public.store_settings set store_name = 'Online Karyana'
 where store_name in ('Grocery Shop', 'Grocery', 'Grocery Store');

-- Extra categories for a product ---------------------------------------------------------------------
--
-- A product keeps its main category (products.category_id) and can also be shown in more categories,
-- e.g. "Shan Biryani" under both "Spices" and "Recipe mixes". The shop lists it in every one of them.
-- Safe to run more than once.

create table if not exists public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (product_id, category_id)
);

create index if not exists product_categories_category_idx on public.product_categories (category_id);

alter table public.product_categories enable row level security;

-- Which product is in which category is public (the shop needs it); only the admin can change it.
drop policy if exists "product_categories_read" on public.product_categories;
create policy "product_categories_read" on public.product_categories for select to anon, authenticated
  using (true);
drop policy if exists "product_categories_admin_insert" on public.product_categories;
create policy "product_categories_admin_insert" on public.product_categories for insert to authenticated
  with check ((select private.is_admin()));
drop policy if exists "product_categories_admin_delete" on public.product_categories;
create policy "product_categories_admin_delete" on public.product_categories for delete to authenticated
  using ((select private.is_admin()));

grant select on public.product_categories to anon, authenticated;
grant insert, delete on public.product_categories to authenticated;

-- Customers can delete their own account (needed for the Google Play listing) -----------------------
--
-- What happens when a customer deletes their account:
--   * their profile, saved addresses, monthly list, voice/photo orders and payment proofs are deleted;
--   * their past orders are KEPT for the shop's records, but the name, phone, address, note and map
--     location on them are wiped and they are no longer linked to any person;
--   * the sign-in account itself is removed, so the same number can register again later.
-- The photo / voice files are removed by the app (it deletes them through the Storage API first).
-- Safe to run more than once.

-- Orders no longer have to belong to a person (so they can outlive the customer).
alter table public.orders alter column user_id drop not null;
alter table public.orders drop constraint if exists orders_user_id_fkey;
alter table public.orders
  add constraint orders_user_id_fkey foreign key (user_id) references public.profiles (id) on delete set null;

-- A customer may delete their own uploaded files (voice notes, order photos, payment screenshots).
drop policy if exists "private_uploads_delete_own" on storage.objects;
create policy "private_uploads_delete_own" on storage.objects for delete to authenticated
  using (
    bucket_id in ('payment-proofs', 'voice-orders')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Please sign in first.' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin') then
    raise exception 'Shop admin accounts cannot be deleted here.' using errcode = '42501';
  end if;
  -- An order that is still on its way must be finished or cancelled first.
  if exists (
    select 1 from public.orders
    where user_id = v_uid and status not in ('delivered', 'cancelled')
  ) then
    raise exception 'You still have an order in progress. Please wait until it is delivered, or call us to cancel it.'
      using errcode = 'P0001';
  end if;

  -- Keep the orders for the shop's books, but remove everything that identifies the customer.
  update public.orders
  set delivery_name = 'Deleted customer',
      delivery_phone = '-',
      delivery_area = '-',
      delivery_address = '-',
      delivery_landmark = null,
      customer_note = null,
      delivery_lat = null,
      delivery_lng = null
  where user_id = v_uid;

  -- Deleting the sign-in account cascades to the profile, addresses, monthly list, voice orders,
  -- payment proofs and phone codes. The orders above are kept (their user_id is set to null).
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 14 masala products in the "sacche" category: unit = packet, price label = "one packet", price 0.
-- They are added HIDDEN (is_active = false) so nobody can order them at Rs 0.
-- Set the selling price (and buying price) of each in Admin -> Products, then switch it on.
-- Safe to run more than once (a product whose web address already exists is skipped).
insert into public.products (category_id, unit_id, name, name_urdu, slug, unit_label, selling_price, is_active, sort_order)
select c.id, (select id from public.units where code = 'packet'), p.name, p.name_urdu, p.slug, 'one packet', 0, false, p.sort
from (values
  ('Biryani Masala',               'بریانی مصالحہ',            'biryani-masala',               1),
  ('Fried Fish Masala',            'فرائی مچھلی مصالحہ',       'fried-fish-masala',            2),
  ('Achari Gosht Masala',          'اچاری گوشت',               'achari-gosht-masala',          3),
  ('Black Pepper Powder',          'کالی مرچ پاؤڈر',           'black-pepper-powder',          4),
  ('Bombay Biryani',               'بمبئی بریانی',              'bombay-biryani',               5),
  ('Shami Kabab Masala',           'شامی کباب',                'shami-kabab-masala',           6),
  ('Chicken White Karahi Masala',  'چکن وائٹ کڑاہی مصالحہ',    'chicken-white-karahi-masala',  7),
  ('Aromatic Garlic Powder',       'خوشبودار لہسن پاؤڈر',      'aromatic-garlic-powder',       8),
  ('Karahi Gosht Masala',          'کڑاہی گوشت',               'karahi-gosht-masala',          9),
  ('Korma Masala',                 'قورمہ مصالحہ',             'korma-masala',                10),
  ('Bombay Biryani Masala',        'بمبئی بریانی مصالحہ',      'bombay-biryani-masala',       11),
  ('Chicken Masala',               'مرغی مصالحہ',              'chicken-masala',              12),
  ('Chicken Tikka Masala',         'چکن تکہ',                  'chicken-tikka-masala',        13),
  ('Fruit Chaat Masala',           'فروٹ چاٹ مصالحہ',          'fruit-chaat-masala',          14)
) as p(name, name_urdu, slug, sort)
join public.categories c on c.slug = 'sacche'
on conflict (slug) do nothing;
