-- ClearBrief Project Memory Schema
-- Run this SQL in your Supabase project's SQL Editor.
-- Enables strict Row Level Security (RLS) so each authenticated user
-- can only access their own projects and extracted project items.

create extension if not exists pgcrypto;

-- 1. Projects table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  status text not null default 'approved' check (status in ('draft', 'approved', 'changes')),
  summary text not null default '',
  original_message text not null default '',
  brief_text text not null default '',
  checklist jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  rejected_items jsonb not null default '[]'::jsonb,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Project items table (normalised for future Change Detection)
create table if not exists public.project_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'deliverable',
      'pages',
      'feature',
      'constraint',
      'date',
      'responsibility',
      'content',
      'definition_of_done'
    )
  ),
  text text not null,
  status text not null check (status in ('confirmed', 'unclear', 'missing', 'answered')),
  quote text not null default '',
  answer text,
  warning text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Indexes for fast lookups per user and project
create index if not exists idx_projects_user_id_updated_at
  on public.projects (user_id, updated_at desc);

create index if not exists idx_project_items_project_id_sort
  on public.project_items (project_id, sort_order asc);

create index if not exists idx_project_items_user_id
  on public.project_items (user_id);

-- Automatically update updated_at on project edits
create or replace function public.set_projects_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row
  execute function public.set_projects_updated_at();

-- Enable Row Level Security (RLS)
alter table public.projects enable row level security;
alter table public.project_items enable row level security;

-- Strict RLS policies for public.projects
drop policy if exists "Users can view own projects" on public.projects;
create policy "Users can view own projects"
  on public.projects for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own projects" on public.projects;
create policy "Users can insert own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own projects" on public.projects;
create policy "Users can update own projects"
  on public.projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can delete own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- Strict RLS policies for public.project_items
drop policy if exists "Users can view own project items" on public.project_items;
create policy "Users can view own project items"
  on public.project_items for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own project items" on public.project_items;
create policy "Users can insert own project items"
  on public.project_items for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own project items" on public.project_items;
create policy "Users can update own project items"
  on public.project_items for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own project items" on public.project_items;
create policy "Users can delete own project items"
  on public.project_items for delete
  using (auth.uid() = user_id);
