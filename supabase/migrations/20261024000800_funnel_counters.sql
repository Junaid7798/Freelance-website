-- First-party funnel counters. One row per day, step and audience with a running total: no visitor id, no
-- cookie, no IP, no timestamp finer than a day, so nothing here can identify a person. The table is private:
-- row level security is on and there are no policies, so only the two functions below (and the table owner) touch
-- it. Both functions are callable by the service role only, the same rule as 20261024000100_lock_public_rpcs.sql,
-- because the app server is the only caller and its /api/funnel route carries the same-origin check and rate limit.
create table private.funnel_daily (
  day date not null,
  step text not null check (step in ('landing_view', 'audience_view', 'studio_open', 'first_link', 'publish_click',
    'signup_done', 'published', 'shared', 'upgrade_view', 'checkout_started', 'paid', 'waitlist_joined')),
  audience text not null check (audience in ('influencers', 'musicians', 'visual-makers', 'general')),
  events integer not null default 0 check (events >= 0),
  primary key (day, step, audience)
);
alter table private.funnel_daily enable row level security;
revoke all on private.funnel_daily from public, anon, authenticated;

create function public.record_funnel_event(p_step text, p_audience text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  audience_key text := coalesce(p_audience, 'general');
begin
  if p_step is null or p_step not in ('landing_view', 'audience_view', 'studio_open', 'first_link', 'publish_click',
    'signup_done', 'published', 'shared', 'upgrade_view', 'checkout_started', 'paid', 'waitlist_joined') then
    raise sqlstate 'PT400' using message = 'Unknown funnel step.';
  end if;
  if audience_key not in ('influencers', 'musicians', 'visual-makers', 'general') then
    raise sqlstate 'PT400' using message = 'Unknown funnel audience.';
  end if;
  insert into private.funnel_daily(day, step, audience, events)
    values ((now() at time zone 'utc')::date, p_step, audience_key, 1)
    on conflict (day, step, audience) do update set events = private.funnel_daily.events + 1;
end;
$$;
revoke all on function public.record_funnel_event(text, text) from public, anon, authenticated;
grant execute on function public.record_funnel_event(text, text) to service_role;

-- Rows for the last p_days UTC days, today included. p_days is clamped to 1..90 (null reads as 30).
create function public.funnel_summary(p_days integer default 30)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', f.day, 'step', f.step, 'audience', f.audience, 'events', f.events)
    order by f.day desc, f.step, f.audience), '[]'::jsonb)
  from private.funnel_daily f
  where f.day > (now() at time zone 'utc')::date - greatest(1, least(coalesce(p_days, 30), 90));
$$;
revoke all on function public.funnel_summary(integer) from public, anon, authenticated;
grant execute on function public.funnel_summary(integer) to service_role;
