-- Longer verification codes (12 random hex characters, was 8). Older codes keep working.
alter table public.certificates
  alter column code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

-- Size limits, so an account can't store huge records through the API.
-- The signature is a PNG data URL, so it gets its own, larger allowance.
alter table public.certificates add constraint certificates_fields_size check (
  jsonb_typeof(fields) = 'object'
  and octet_length((fields - 'signature')::text) <= 30000
  and octet_length(fields::text) <= 530000
);
alter table public.saved_templates add constraint saved_templates_layout_size
  check (octet_length(layout::text) <= 30000);
alter table public.clients add constraint clients_field_sizes check (
  char_length(client) <= 300 and char_length(location) <= 300
  and char_length(email) <= 254 and char_length(phone) <= 50
);
alter table public.reminders add constraint reminders_key_size check (char_length(machine_key) <= 1000);
alter table public.uploaded_records add constraint uploaded_records_field_sizes check (
  char_length(client) <= 300 and char_length(location) <= 300 and char_length(machine) <= 300
  and char_length(old_number) <= 200 and char_length(notes) <= 5000
  and char_length(file_path) <= 500 and char_length(file_name) <= 500 and char_length(mime) <= 200
);

-- The free limit counted without a lock, so requests sent at the same moment
-- could all pass. The lock makes one account's inserts wait for each other.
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
  perform pg_advisory_xact_lock(hashtextextended('free_certificates:' || new.owner_id::text, 0));

  select count(*) into cert_count
  from public.certificates
  where owner_id = new.owner_id;

  select coalesce((raw_app_meta_data->>'paid')::boolean, false) into is_paid
  from auth.users
  where id = new.owner_id;

  if cert_count >= 5 and not coalesce(is_paid, false) then
    raise exception 'Free certificate limit reached (5). A paid plan is required.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;
revoke all on function public.enforce_free_certificate_limit() from public, anon, authenticated;

-- Rights the app never uses.
revoke truncate, references, trigger on public.clients, public.reminders, public.uploaded_records from authenticated;

-- Who receives automatic reminders, and who asked us to stop. The token is in
-- the email's stop link. Stopping counts for every technician.
create table public.reminder_recipients (
  email text primary key check (email = lower(email)),
  token uuid not null unique default gen_random_uuid(),
  stopped_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reminder_recipients enable row level security;
revoke all on public.reminder_recipients from anon, authenticated;
grant select, insert on public.reminder_recipients to service_role;

create or replace function public.stop_reminders(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.reminder_recipients set stopped_at = coalesce(stopped_at, now()) where token = p_token;
  return found;
end;
$$;
revoke all on function public.stop_reminders(uuid) from public;
grant execute on function public.stop_reminders(uuid) to anon, authenticated;
