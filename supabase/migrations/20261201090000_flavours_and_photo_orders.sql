-- 1. Product flavours, e.g. Tang: Orange / Mango / Lemon — same price, different taste and photo.
--
-- A flavour is a product row like a size (variant_of = the main product) with `flavour` filled in.
-- The database copies the name, price, buying rules, category and supplier price from the main product,
-- so the admin only types the flavour name and (optionally) picks a photo. Cart, orders, the Monthly List
-- and reports need no change: each flavour is its own product with a name like "Tang (Orange)".

alter table public.products
  add column if not exists flavour text,
  add column if not exists flavour_urdu text;

alter table public.products drop constraint if exists products_flavour_len;
alter table public.products drop constraint if exists products_flavour_urdu_len;
alter table public.products
  add constraint products_flavour_len check (flavour is null or char_length(flavour) between 1 and 40),
  add constraint products_flavour_urdu_len check (flavour_urdu is null or char_length(flavour_urdu) <= 40);

create unique index if not exists products_flavour_unique on public.products (variant_of, lower(flavour))
  where flavour is not null;

-- Keeps a flavour in step with its main product.
create or replace function private.sync_flavour_from_main()
returns trigger language plpgsql set search_path = '' as $$
declare
  m public.products;
begin
  if new.flavour is null then
    new.flavour_urdu := null;
    return new;
  end if;
  new.flavour := btrim(new.flavour);
  new.flavour_urdu := nullif(btrim(coalesce(new.flavour_urdu, '')), '');

  if new.variant_of is null then
    -- The main product was deleted: keep this row as a normal product with its full name.
    new.flavour := null;
    new.flavour_urdu := null;
    return new;
  end if;

  select * into m from public.products p where p.id = new.variant_of;
  if not found then
    return new;
  end if;

  -- Names may be at most 120 characters: shorten the main name if the flavour would push it over.
  new.name := left(m.name, 120 - char_length(new.flavour) - 3) || ' (' || new.flavour || ')';
  new.name_urdu := case
    when m.name_urdu is null then null
    else m.name_urdu || coalesce(' (' || new.flavour_urdu || ')', '')
  end;
  new.selling_price := m.selling_price;
  new.purchase_method := m.purchase_method;
  new.min_qty := m.min_qty;
  new.max_qty := m.max_qty;
  new.qty_step := m.qty_step;
  new.min_amount := m.min_amount;
  new.max_amount := m.max_amount;
  new.unit_id := m.unit_id;
  new.unit_label := m.unit_label;
  new.category_id := m.category_id;
  new.description := m.description;
  new.is_featured := false;
  return new;
end;
$$;
revoke execute on function private.sync_flavour_from_main() from public, anon, authenticated;

drop trigger if exists products_sync_flavour on public.products;
create trigger products_sync_flavour
  before insert or update on public.products
  for each row execute function private.sync_flavour_from_main();

-- When the main product changes (price, name, rules…), its flavours follow.
create or replace function private.push_main_to_flavours()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.products p set updated_at = now()
   where p.variant_of = new.id and p.flavour is not null;
  return null;
end;
$$;
revoke execute on function private.push_main_to_flavours() from public, anon, authenticated;

drop trigger if exists products_push_to_flavours on public.products;
create trigger products_push_to_flavours
  after update on public.products
  for each row
  when (new.variant_of is null and (
    old.name, old.name_urdu, old.selling_price, old.purchase_method, old.min_qty, old.max_qty, old.qty_step,
    old.min_amount, old.max_amount, old.unit_id, old.unit_label, old.category_id, old.description
  ) is distinct from (
    new.name, new.name_urdu, new.selling_price, new.purchase_method, new.min_qty, new.max_qty, new.qty_step,
    new.min_amount, new.max_amount, new.unit_id, new.unit_label, new.category_id, new.description
  ))
  execute function private.push_main_to_flavours();

-- Supplier price: a new flavour gets the main product's, and later changes to the main one are copied.
create or replace function private.copy_cost_to_new_flavour()
returns trigger language plpgsql set search_path = '' as $$
begin
  insert into public.product_costs (product_id, supplier_price)
  select new.id, c.supplier_price from public.product_costs c where c.product_id = new.variant_of
  on conflict (product_id) do update set supplier_price = excluded.supplier_price;
  return null;
end;
$$;
revoke execute on function private.copy_cost_to_new_flavour() from public, anon, authenticated;

drop trigger if exists products_flavour_cost on public.products;
create trigger products_flavour_cost
  after insert on public.products
  for each row when (new.flavour is not null and new.variant_of is not null)
  execute function private.copy_cost_to_new_flavour();

create or replace function private.push_cost_to_flavours()
returns trigger language plpgsql set search_path = '' as $$
begin
  insert into public.product_costs (product_id, supplier_price)
  select p.id, new.supplier_price from public.products p
   where p.variant_of = new.product_id and p.flavour is not null
  on conflict (product_id) do update set supplier_price = excluded.supplier_price;
  return null;
end;
$$;
revoke execute on function private.push_cost_to_flavours() from public, anon, authenticated;

drop trigger if exists product_costs_push_to_flavours on public.product_costs;
create trigger product_costs_push_to_flavours
  after insert or update of supplier_price on public.product_costs
  for each row execute function private.push_cost_to_flavours();

-- 2. Order by photos: up to 3 photos, with or without a voice message ---------------------------

alter table public.voice_orders alter column audio_path drop not null;

alter table public.voice_orders
  add column if not exists photo_paths text[] not null default '{}';

alter table public.voice_orders drop constraint if exists voice_orders_photo_count;
alter table public.voice_orders drop constraint if exists voice_orders_has_content;
alter table public.voice_orders
  add constraint voice_orders_photo_count check (cardinality(photo_paths) <= 3),
  add constraint voice_orders_has_content check (audio_path is not null or cardinality(photo_paths) > 0);

-- Customers may only point at files in their own folder.
create or replace function private.check_voice_order_files()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_prefix text := new.user_id::text || '/';
  v_path text;
begin
  if new.audio_path is not null and left(new.audio_path, length(v_prefix)) <> v_prefix then
    raise exception 'bad_file_path';
  end if;
  foreach v_path in array new.photo_paths loop
    if left(v_path, length(v_prefix)) <> v_prefix then
      raise exception 'bad_file_path';
    end if;
  end loop;
  return new;
end;
$$;
revoke execute on function private.check_voice_order_files() from public, anon, authenticated;

drop trigger if exists voice_orders_check_files on public.voice_orders;
create trigger voice_orders_check_files
  before insert on public.voice_orders
  for each row execute function private.check_voice_order_files();

update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array[
    'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a', 'audio/wav',
    'image/webp', 'image/jpeg', 'image/png'
  ]
  where id = 'voice-orders';

-- The admin's WhatsApp alert now also says how many photos came with the order.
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
