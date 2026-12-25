-- People can sign in before they confirm their email, but must confirm it
-- before they issue their first certificate.
-- With "Confirm email" off, Supabase marks every address as confirmed at sign-up,
-- so email_confirmed_at proves nothing. What does: a session opened from an email
-- link or by Google, which the signed token records in its amr claim.

create table if not exists public.confirmed_emails (
  user_id uuid primary key references auth.users (id) on delete cascade,
  confirmed_at timestamptz not null default now()
);

alter table public.confirmed_emails enable row level security;
revoke all on public.confirmed_emails from anon, authenticated;
grant all on public.confirmed_emails to service_role;

-- Everyone who signed up while Supabase still required the link has confirmed.
insert into public.confirmed_emails (user_id, confirmed_at)
select id, email_confirmed_at from auth.users where email_confirmed_at is not null
on conflict do nothing;

-- True when the caller has confirmed, now or before. Remembers it, so later
-- password sign-ins and other devices count too.
create or replace function public.confirm_my_email()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  methods text[];
  is_new boolean;
begin
  if uid is null then
    return false;
  end if;
  if exists (select 1 from public.confirmed_emails where user_id = uid) then
    return true;
  end if;

  select coalesce(array_agg(a ->> 'method'), '{}') into methods
  from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a;
  if not methods && array['otp', 'magiclink', 'oauth'] then
    return false;
  end if;

  insert into public.confirmed_emails (user_id) values (uid) on conflict do nothing;
  is_new := found;

  -- Someone else may have signed up with this address and a password of their own
  -- before its owner came in with Google. Drop that password and its sessions.
  if is_new and 'oauth' = any (methods) then
    update auth.users set encrypted_password = null
    where id = uid and coalesce(encrypted_password, '') <> '';
    if found then
      delete from auth.sessions
      where user_id = uid and id is distinct from (auth.jwt() ->> 'session_id')::uuid;
    end if;
  end if;
  return true;
end;
$$;

revoke all on function public.confirm_my_email() from public, anon;
grant execute on function public.confirm_my_email() to authenticated;

create or replace function public.require_confirmed_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.confirm_my_email() then
    raise exception 'Email not confirmed. Open the link we sent before issuing a certificate.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.require_confirmed_email() from public, anon, authenticated;

drop trigger if exists require_confirmed_email on public.certificates;
create trigger require_confirmed_email
  before insert on public.certificates
  for each row
  execute function public.require_confirmed_email();
