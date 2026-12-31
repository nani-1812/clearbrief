alter table public.project_items
  add column if not exists answer text;

alter table public.project_items
  drop constraint if exists project_items_status_check;

alter table public.project_items
  add constraint project_items_status_check
  check (status in ('confirmed', 'unclear', 'missing', 'answered'));

with migrated as (
  update public.project_items
  set
    status = 'answered',
    answer = coalesce(nullif(btrim(answer), ''), text),
    quote = ''
  where status = 'confirmed'
    and btrim(coalesce(quote, '')) = ''
  returning id
)
select count(*) as migrated_rows from migrated;
