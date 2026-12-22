-- Custom certificate templates saved by technicians to their account.
-- A technician can reopen a saved template later instead of rebuilding the field list.

create table if not exists public.saved_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  layout jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);

create index if not exists saved_templates_owner_id_idx on public.saved_templates (owner_id);

alter table public.saved_templates enable row level security;

create policy "Technicians read their own templates"
  on public.saved_templates for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Technicians insert their own templates"
  on public.saved_templates for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Technicians update their own templates"
  on public.saved_templates for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Technicians delete their own templates"
  on public.saved_templates for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

revoke all on public.saved_templates from anon;
revoke all on public.saved_templates from authenticated;
grant select, insert, update, delete on public.saved_templates to authenticated;
