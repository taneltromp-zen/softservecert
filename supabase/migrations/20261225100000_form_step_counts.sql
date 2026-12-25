-- How far people get in the certificate form: one running total per day, step
-- and screen size. No visitor, account, IP address or form content is stored.

create table if not exists public.form_step_counts (
  day date not null default current_date,
  step text not null,
  phone boolean not null,
  total bigint not null default 0,
  primary key (day, step, phone)
);

-- No policies: only the function below writes, and only the project owner reads.
alter table public.form_step_counts enable row level security;
revoke all on public.form_step_counts from anon, authenticated;

create or replace function public.count_form_step(p_step text, p_phone boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A fixed list keeps the table to a few rows a day, whatever is sent.
  if p_phone is null or p_step is null or p_step not in (
    'seen', 'client', 'dates', 'work', 'details', 'custom',
    'preview', 'sign_in', 'blocked', 'free_limit', 'issued'
  ) then
    return;
  end if;
  insert into public.form_step_counts as c (day, step, phone, total)
  values (current_date, p_step, p_phone, 1)
  on conflict (day, step, phone) do update set total = c.total + 1;
end;
$$;

revoke all on function public.count_form_step(text, boolean) from public;
grant execute on function public.count_form_step(text, boolean) to anon, authenticated;

comment on table public.form_step_counts is
  'Daily totals of certificate form steps reached. Anonymous: no visitor or content.';
