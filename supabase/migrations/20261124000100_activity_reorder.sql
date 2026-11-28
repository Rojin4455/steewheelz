-- Skip activity-log entries for drag-and-drop reordering (position-only updates).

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

  -- reordering (position-only changes) isn't worth a log entry
  if tg_op = 'UPDATE'
     and (to_jsonb(new) - 'position' - 'updated_at') = (to_jsonb(old) - 'position' - 'updated_at') then
    return new;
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
