-- ============================================================================
-- Steewheelz — content management
--
--   site_content   editable copy & settings, one JSON document per section
--   faqs           Custom-builds page FAQ
--   activity_log   audit trail of admin changes (written by triggers)
--   products       + seo_title / seo_description
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Site content (key → JSON document). Code ships defaults for every key, so a
-- missing row simply means "use the default".
-- ---------------------------------------------------------------------------
create table public.site_content (
  key        text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  data       jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger site_content_updated_at
  before update on public.site_content
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- FAQs
-- ---------------------------------------------------------------------------
create table public.faqs (
  id           uuid primary key default gen_random_uuid(),
  question     text not null check (length(trim(question)) > 0),
  answer       text not null check (length(trim(answer)) > 0),
  position     integer not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index faqs_position_idx on public.faqs (is_published, position);

create trigger faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Product SEO overrides (optional; storefront falls back to name/description)
-- ---------------------------------------------------------------------------
alter table public.products
  add column seo_title       text,
  add column seo_description text;

-- ---------------------------------------------------------------------------
-- Activity log
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id          bigint generated always as identity primary key,
  entity      text not null,           -- table name
  entity_id   text,
  action      text not null check (action in ('created', 'updated', 'deleted')),
  label       text,                    -- human-readable name at time of change
  actor       uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index activity_log_created_idx on public.activity_log (created_at desc);

create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rec   jsonb := to_jsonb(coalesce(new, old));
  act   text  := case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end;
  lbl   text;
  rid   text;
begin
  -- only log changes made through the API by a signed-in user (skips seeds/migrations)
  if auth.uid() is null then
    return coalesce(new, old);
  end if;

  rid := coalesce(rec ->> 'id', rec ->> 'key');
  lbl := coalesce(rec ->> 'name', rec ->> 'question', rec ->> 'alt', rec ->> 'key', rec ->> 'product_name');

  -- image rows: label with their product's name
  if tg_table_name = 'product_images' then
    select 'Photo · ' || p.name into lbl from public.products p where p.id = (rec ->> 'product_id')::uuid;
  end if;

  -- collapse bursts (e.g. reordering 10 images) into one entry per minute
  if act = 'updated' and exists (
    select 1 from public.activity_log
    where entity = tg_table_name and entity_id = rid and actor = auth.uid()
      and action = 'updated' and created_at > now() - interval '1 minute'
  ) then
    return new;
  end if;

  insert into public.activity_log (entity, entity_id, action, label, actor)
  values (tg_table_name, rid, act, left(lbl, 200), auth.uid());
  return coalesce(new, old);
end;
$$;

create trigger products_activity       after insert or update or delete on public.products       for each row execute function public.log_activity();
create trigger categories_activity     after insert or update or delete on public.categories     for each row execute function public.log_activity();
create trigger product_images_activity after insert or delete           on public.product_images for each row execute function public.log_activity();
create trigger faqs_activity           after insert or update or delete on public.faqs           for each row execute function public.log_activity();
create trigger site_content_activity   after insert or update           on public.site_content   for each row execute function public.log_activity();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.site_content enable row level security;
alter table public.faqs         enable row level security;
alter table public.activity_log enable row level security;

create policy "site_content: public read" on public.site_content
  for select to anon, authenticated using (true);
create policy "site_content: admin insert" on public.site_content
  for insert to authenticated with check (public.is_admin());
create policy "site_content: admin update" on public.site_content
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "site_content: admin delete" on public.site_content
  for delete to authenticated using (public.is_admin());

create policy "faqs: public read published" on public.faqs
  for select to anon, authenticated using (is_published or public.is_admin());
create policy "faqs: admin insert" on public.faqs
  for insert to authenticated with check (public.is_admin());
create policy "faqs: admin update" on public.faqs
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "faqs: admin delete" on public.faqs
  for delete to authenticated using (public.is_admin());

create policy "activity_log: admin read" on public.activity_log
  for select to authenticated using (public.is_admin());

-- ============================================================================
-- Grants (see 20261123000100_grants.sql for why these are explicit)
-- ============================================================================
grant select on public.site_content, public.faqs to anon;
grant select, insert, update, delete on public.site_content, public.faqs to authenticated;
grant select on public.activity_log to authenticated;

-- ============================================================================
-- Seed FAQs (from the original Custom page)
-- ============================================================================
insert into public.faqs (question, answer, position) values
  ('What can you build?', 'Almost any building or scene — shops, homes, petrol pumps, restaurants, workshops, offices, temples and more. If you can photograph it, we can usually miniaturise it.', 0),
  ('What scale do you work in?', 'Our standard is 1:64, which matches most diecast collector cars. We can also build at 1:43, 1:87 or 1:24 on request.', 1),
  ('How long does a custom build take?', 'Most commissions take 3–5 weeks depending on size and detail. We’ll confirm a timeline before we begin.', 2),
  ('How much does it cost?', 'Every commission is quoted individually based on size, complexity and lighting. Send us your photos on WhatsApp for a quick estimate.', 3),
  ('Can you add lighting or custom signage?', 'Yes — LED lighting, custom shop names, logos, number plates and even tiny figures of real people.', 4);
