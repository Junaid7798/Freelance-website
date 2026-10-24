-- 20261024000800: funnel counters are service-role only, whitelisted, and count per day, step and audience.
\ir ../lib/billing-helpers.sql

begin;

do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    execute format('set local role %I', r);
    begin
      perform public.record_funnel_event('landing_view');
      raise exception 'FAIL: % could execute record_funnel_event', r;
    exception when insufficient_privilege then null; end;
    begin
      perform public.funnel_summary(30);
      raise exception 'FAIL: % could execute funnel_summary', r;
    exception when insufficient_privilege then null; end;
    begin
      perform 1 from private.funnel_daily;
      raise exception 'FAIL: % could read private.funnel_daily', r;
    exception when insufficient_privilege then null; end;
    reset role;
  end loop;
end $$;

-- service_role can call it; an unknown step or audience is a PT400 and writes nothing.
set local role service_role;
do $$
begin
  perform public.record_funnel_event('landing_view');
  begin
    perform public.record_funnel_event('page_view');
    raise exception 'FAIL: unknown step accepted';
  exception when sqlstate 'PT400' then null; end;
  begin
    perform public.record_funnel_event(null);
    raise exception 'FAIL: null step accepted';
  exception when sqlstate 'PT400' then null; end;
  begin
    perform public.record_funnel_event('landing_view', 'plumbers');
    raise exception 'FAIL: unknown audience accepted';
  exception when sqlstate 'PT400' then null; end;
  begin
    perform public.record_funnel_event('landing_view', '');
    raise exception 'FAIL: empty audience accepted';
  exception when sqlstate 'PT400' then null; end;
end $$;
reset role;

-- Counting: a null audience is general, repeats add up, audiences and steps stay apart.
delete from private.funnel_daily;
set local role service_role;
select public.record_funnel_event('landing_view');
select public.record_funnel_event('landing_view', null);
select public.record_funnel_event('landing_view', 'general');
select public.record_funnel_event('landing_view', 'musicians');
select public.record_funnel_event('studio_open', 'musicians');
select public.record_funnel_event('waitlist_joined', 'visual-makers');
reset role;

do $$
declare today date := (now() at time zone 'utc')::date; summary jsonb;
begin
  perform dbtest.assert((select events from private.funnel_daily where day = today and step = 'landing_view' and audience = 'general') = 3,
    'null and general audiences count together');
  perform dbtest.assert((select events from private.funnel_daily where day = today and step = 'landing_view' and audience = 'musicians') = 1,
    'an audience keeps its own counter');
  perform dbtest.assert((select count(*) from private.funnel_daily) = 4, 'rejected calls wrote nothing');

  set local role service_role;
  summary := public.funnel_summary(30);
  reset role;
  perform dbtest.assert(jsonb_array_length(summary) = 4, 'the summary lists every counter');
  perform dbtest.assert((select count(*) from jsonb_array_elements(summary) e where e->>'day' = today::text
    and e->>'step' = 'landing_view' and e->>'audience' = 'general' and (e->>'events')::integer = 3) = 1,
    'a summary row carries day, step, audience and events');

  -- The window: p_days = 1 is today only, older rows drop out, and p_days is clamped to 1..90.
  insert into private.funnel_daily values (today - 1, 'paid', 'general', 5), (today - 40, 'paid', 'general', 7),
    (today - 95, 'paid', 'general', 9);
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(1)) = 4, 'one day is today only');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(2)) = 5, 'two days include yesterday');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(30)) = 5, 'thirty days stop before day 40');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(90)) = 6, 'ninety days reach day 40 but not day 95');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(5000)) = 6, 'p_days is capped at 90');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(0)) = 4, 'p_days below 1 reads as 1');
  perform dbtest.assert(jsonb_array_length(public.funnel_summary(null)) = 5, 'a null p_days reads as 30');
  perform dbtest.assert((public.funnel_summary(30)->0->>'day')::date = today, 'the newest day comes first');
end $$;

rollback;
drop schema dbtest cascade;
