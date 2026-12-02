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
