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
