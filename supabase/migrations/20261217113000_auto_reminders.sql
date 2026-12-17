-- Automatic reminder emails: a technician switches a client on, and a daily
-- job emails that client 3 days before each machine's due date (via Resend).

alter table public.clients add column auto_remind boolean not null default false;

-- The send-reminders Edge Function reads with the service role.
grant select on public.clients to service_role;
grant select, insert on public.reminders to service_role;
grant select on public.certificates to service_role;

-- Random secret the cron job sends, so only it can trigger sends.
select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'reminders_cron_secret', 'Sent by the send-reminders cron job');

create or replace function public.reminders_cron_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'reminders_cron_secret' and decrypted_secret = p_secret);
$$;
revoke execute on function public.reminders_cron_ok(text) from public, anon, authenticated;
grant execute on function public.reminders_cron_ok(text) to service_role;

-- Every day at 13:00 UTC (morning in the US).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'send-reminders-daily',
  '0 13 * * *',
  $$
  select net.http_post(
    url := 'https://qbbkghmpeendwydwqlsf.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
