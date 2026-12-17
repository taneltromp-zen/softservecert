-- Old certificates a technician uploads (PDF or photo), filed by client and machine.
-- Kept apart from public.certificates: these were not issued here and have no verify code.
create table public.uploaded_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client text not null,
  location text not null default '',
  machine text not null default '',
  date date not null,
  nextdue date,
  old_number text not null default '',
  notes text not null default '',
  file_path text not null,
  file_name text not null default '',
  mime text not null default '',
  size integer not null default 0,
  created_at timestamptz not null default now()
);
create index uploaded_records_owner on public.uploaded_records (owner_id, date desc);
alter table public.uploaded_records enable row level security;
create policy "Technicians read their own uploads" on public.uploaded_records for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Technicians add their own uploads" on public.uploaded_records for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Technicians update their own uploads" on public.uploaded_records for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Technicians delete their own uploads" on public.uploaded_records for delete to authenticated using ((select auth.uid()) = owner_id);
revoke all on public.uploaded_records from anon;
grant select, insert, update, delete on public.uploaded_records to authenticated;
grant select on public.uploaded_records to service_role;

-- Private bucket; each technician's files sit under a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('old-certificates', 'old-certificates', false, 15728640,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
create policy "Technicians read their own old certificates" on storage.objects for select to authenticated
  using (bucket_id = 'old-certificates' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Technicians upload their own old certificates" on storage.objects for insert to authenticated
  with check (bucket_id = 'old-certificates' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Technicians delete their own old certificates" on storage.objects for delete to authenticated
  using (bucket_id = 'old-certificates' and (storage.foldername(name))[1] = (select auth.uid())::text);
