-- Server-side free certificate limit.
-- Users may create at most 5 certificates unless they have an active paid
-- plan marker in their user metadata (app_metadata.paid = true).
-- This prevents bypassing the limit by calling the API directly.

create or replace function public.enforce_free_certificate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cert_count integer;
  is_paid boolean;
begin
  -- Count existing certificates for this user
  select count(*) into cert_count
  from public.certificates
  where owner_id = new.owner_id;

  -- Check for a paid marker in auth.users raw_app_meta_data
  select coalesce((raw_app_meta_data->>'paid')::boolean, false) into is_paid
  from auth.users
  where id = new.owner_id;

  if cert_count >= 5 and not is_paid then
    raise exception 'Free certificate limit reached (5). A paid plan is required.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_free_certificate_limit on public.certificates;
create trigger enforce_free_certificate_limit
  before insert on public.certificates
  for each row
  execute function public.enforce_free_certificate_limit();

comment on function public.enforce_free_certificate_limit() is
  'Blocks certificate inserts after 5 free ones unless auth.users.raw_app_meta_data.paid is true.';
