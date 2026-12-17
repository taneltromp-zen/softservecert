-- Client contacts for due-date reminders. Kept out of certificates.fields,
-- because verify_certificate shows those fields to anyone with the code.
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client text not null,
  location text not null default '',
  email text not null default '',
  phone text not null default '',
  updated_at timestamptz not null default now(),
  unique (owner_id, client, location)
);
alter table public.clients enable row level security;
create policy "Technicians read their own clients" on public.clients for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Technicians add their own clients" on public.clients for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Technicians update their own clients" on public.clients for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Technicians delete their own clients" on public.clients for delete to authenticated using ((select auth.uid()) = owner_id);
revoke all on public.clients from anon;
grant select, insert, update, delete on public.clients to authenticated;

-- Which reminders went out, so the due list can say "Reminded 12 Dec".
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  machine_key text not null,
  due date not null,
  channel text not null check (channel in ('sms', 'email', 'calendar', 'auto')),
  sent_at timestamptz not null default now()
);
create index reminders_owner_machine on public.reminders (owner_id, machine_key);
alter table public.reminders enable row level security;
create policy "Technicians read their own reminders" on public.reminders for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Technicians log their own reminders" on public.reminders for insert to authenticated with check ((select auth.uid()) = owner_id);
revoke all on public.reminders from anon;
grant select on public.reminders to authenticated;
grant insert (machine_key, due, channel) on public.reminders to authenticated;

create index if not exists certificates_owner_created on public.certificates (owner_id, created_at desc);
