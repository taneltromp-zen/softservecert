-- Certificates saved by signed-in technicians, checkable by anyone who has
-- both the certificate number and its verification code.

create sequence if not exists public.certificate_number_seq;

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  number text not null unique
    default ('SSC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.certificate_number_seq')::text, 4, '0')),
  -- Random code printed on the paper and in the QR link. Without it a
  -- sequential number alone can't be used to read someone's certificate.
  code text not null
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lang text not null default 'en' check (lang in ('en', 'es', 'fr', 'de')),
  fields jsonb not null,
  created_at timestamptz not null default now()
);

create index certificates_owner_id_idx on public.certificates (owner_id);

alter table public.certificates enable row level security;

-- Technicians see and create only their own certificates. No update or
-- delete policy: an issued certificate can't be changed.
create policy "Technicians read their own certificates"
  on public.certificates for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Technicians create their own certificates"
  on public.certificates for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

revoke all on public.certificates from anon;
-- Technicians only send lang and fields; number, code and owner are set here.
revoke all on public.certificates from authenticated;
grant select on public.certificates to authenticated;
grant insert (lang, fields) on public.certificates to authenticated;
grant usage on sequence public.certificate_number_seq to authenticated;

-- Public lookup: one certificate, only with the right number and code.
-- Runs as definer because anon has no access to the table; it returns a
-- single row and never lists.
create or replace function public.verify_certificate(p_number text, p_code text)
returns table (number text, lang text, fields jsonb, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.number, c.lang, c.fields, c.created_at
  from public.certificates c
  where c.number = upper(trim(p_number))
    and c.code = upper(trim(p_code))
  limit 1;
$$;

revoke execute on function public.verify_certificate(text, text) from public;
grant execute on function public.verify_certificate(text, text) to anon, authenticated;
