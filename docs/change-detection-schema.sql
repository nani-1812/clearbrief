-- ClearBrief Change Detection Schema
-- Run this SQL in your Supabase project's SQL Editor (after project-memory-schema.sql).
-- Enables strict Row Level Security (RLS) so each authenticated user
-- can only access change records for their own projects.

create table if not exists public.project_changes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  change_type text not null check (change_type in ('added', 'removed', 'modified', 'unchanged')),
  category text not null,
  old_value text not null default '',
  new_value text not null default '',
  old_status text,
  new_status text,
  quote text not null default '',
  old_version integer not null,
  new_version integer not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'kept', 'asked')),
  created_at timestamptz not null default now()
);

create index if not exists idx_project_changes_project_id_created
  on public.project_changes (project_id, created_at desc);

create index if not exists idx_project_changes_user_id
  on public.project_changes (user_id);

alter table public.project_changes enable row level security;

drop policy if exists "Users can view own project changes" on public.project_changes;
create policy "Users can view own project changes"
  on public.project_changes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own project changes" on public.project_changes;
create policy "Users can insert own project changes"
  on public.project_changes for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own project changes" on public.project_changes;
create policy "Users can update own project changes"
  on public.project_changes for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own project changes" on public.project_changes;
create policy "Users can delete own project changes"
  on public.project_changes for delete
  using (auth.uid() = user_id);
