-- ============================================================================
-- Steewheelz — initial schema
--
-- Tables:   admins · categories · products · product_images · enquiries
-- Storage:  product-images (public bucket)
-- Security: anyone may READ active catalogue rows and CREATE an enquiry;
--           only users listed in `admins` may write anything.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- security definer so policies can call it without granting read on `admins`
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  tagline     text,
  description text,
  cover_url   text,                          -- optional real cover photo
  art         jsonb not null default '{}',   -- placeholder-art spec
  position    integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
create table public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sku               text not null unique,
  name              text not null,
  category_id       uuid not null references public.categories (id) on delete restrict,
  price             integer not null check (price >= 0),          -- INR, whole rupees
  compare_at_price  integer check (compare_at_price is null or compare_at_price >= 0),
  badge             text,
  featured          boolean not null default false,
  is_new            boolean not null default false,
  availability      text not null default 'In stock'
                    check (availability in ('In stock', 'Made to order', 'Sold out')),
  short_description text,
  description       text[] not null default '{}',  -- paragraphs
  highlights        text[] not null default '{}',
  specs             jsonb not null default '[]',   -- ordered: [{ "label": "Scale", "value": "1:64" }]
  art               jsonb not null default '{}',   -- placeholder-art spec (used when no images)
  position          integer not null default 0,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index products_category_idx on public.products (category_id);
create index products_active_idx on public.products (is_active, position);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Product images
-- ---------------------------------------------------------------------------
create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  url          text not null,       -- public URL (Storage) or site path (/products/…)
  storage_path text,                -- set when the file lives in the product-images bucket
  alt          text not null default '',
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, position);

-- ---------------------------------------------------------------------------
-- Enquiries (WhatsApp click log + status tracking for the admin)
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('product', 'general', 'custom')),
  intent       text check (intent in ('buy', 'question')),
  product_id   uuid references public.products (id) on delete set null,
  product_name text,                -- snapshot, survives product deletion
  product_sku  text,
  page_url     text,
  status       text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  notes        text,
  created_at   timestamptz not null default now()
);

create index enquiries_created_idx on public.enquiries (created_at desc);

-- ============================================================================
-- Row-level security
-- ============================================================================
alter table public.admins         enable row level security;
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.enquiries      enable row level security;

-- admins: a signed-in user may only see their own row (used to check admin status)
create policy "admins: read own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- categories
create policy "categories: public read active" on public.categories
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "categories: admin insert" on public.categories
  for insert to authenticated with check (public.is_admin());
create policy "categories: admin update" on public.categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "categories: admin delete" on public.categories
  for delete to authenticated using (public.is_admin());

-- products
create policy "products: public read active" on public.products
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "products: admin insert" on public.products
  for insert to authenticated with check (public.is_admin());
create policy "products: admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "products: admin delete" on public.products
  for delete to authenticated using (public.is_admin());

-- product images (visible when their product is visible)
create policy "product_images: public read" on public.product_images
  for select to anon, authenticated using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );
create policy "product_images: admin insert" on public.product_images
  for insert to authenticated with check (public.is_admin());
create policy "product_images: admin update" on public.product_images
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "product_images: admin delete" on public.product_images
  for delete to authenticated using (public.is_admin());

-- enquiries: anyone may log one (status/notes locked to defaults); only admins read/manage
create policy "enquiries: public insert" on public.enquiries
  for insert to anon, authenticated with check (status = 'new' and notes is null);
create policy "enquiries: admin read" on public.enquiries
  for select to authenticated using (public.is_admin());
create policy "enquiries: admin update" on public.enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "enquiries: admin delete" on public.enquiries
  for delete to authenticated using (public.is_admin());

-- ============================================================================
-- Storage: product-images bucket (public read, admin write)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy "product-images: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "product-images: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "product-images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
