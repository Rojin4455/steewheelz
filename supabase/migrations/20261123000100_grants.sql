-- ============================================================================
-- Table privileges for the API roles.
--
-- Newer Supabase projects no longer auto-grant privileges on new tables to
-- `anon` / `authenticated`. These grants only open the door to the table;
-- row-level security (see init migration) still decides which rows each
-- role may read or write.
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- public catalogue: read-only for visitors
grant select on public.categories, public.products, public.product_images to anon;

-- enquiries: visitors may only log a click (no reading back)
grant insert on public.enquiries to anon;

-- signed-in users: full table access, narrowed by RLS to admins only
grant select, insert, update, delete
  on public.categories, public.products, public.product_images, public.enquiries
  to authenticated;

-- admin check reads own row only (RLS)
grant select on public.admins to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
