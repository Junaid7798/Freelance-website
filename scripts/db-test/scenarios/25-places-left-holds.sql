-- 20261025000100: the public early-places count and billing_account_state.earlyRemaining keep a place taken while a
-- queued webhook holds its expired checkout, using the same predicate as billing_release_founder_reservations.
\ir ../lib/billing-helpers.sql

create function dbtest.event(id text, kind text, hint jsonb) returns void language sql as $$
  select public.billing_receive_event(id, md5(id) || md5(id), kind, jsonb_build_object('type', kind) || hint)
$$;

-- Returns the public count after checking it equals the account state's earlyRemaining.
create function dbtest.counts(uid uuid, pid uuid) returns integer language plpgsql as $$
declare n integer := public.billing_early_places_left();
begin
  perform dbtest.assert(n::text = public.billing_account_state(uid, pid)->>'earlyRemaining',
    'public count ' || n || ' equals earlyRemaining ' || (public.billing_account_state(uid, pid)->>'earlyRemaining'));
  return n;
end $$;

select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('h1'); p uuid := dbtest.mkprofile(u,'h1'); c uuid; r jsonb;
begin
  perform dbtest.assert(dbtest.counts(u, p) = 100, 'all 100 places are open at the start');
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_h1', 'https://pay.example/h1');
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a fresh reservation takes a place');

  -- Expired, unpaid, nothing queued: open again.
  perform dbtest.age(c);
  perform dbtest.assert(dbtest.counts(u, p) = 100, 'expired unpaid reservation with no queued event counts as open');

  -- A queued payment event for it: still taken, until the event is processed or dead-lettered.
  perform dbtest.event('evt_h1', 'payment.succeeded', jsonb_build_object('checkout', c::text, 'session', 'sess_h1'));
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a queued event keeps the expired reservation taken');
  perform dbtest.assert((public.billing_release_founder_reservations()->>'released')::int = 0,
    'and the release function agrees: nothing is freed');
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'the count is the same after the release ran');
  update public.billing_events set status = 'retry' where event_id = 'evt_h1';
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a retry event also holds it');
  update public.billing_events set status = 'dead' where event_id = 'evt_h1';
  perform dbtest.assert(dbtest.counts(u, p) = 100, 'a dead-lettered event no longer holds it');
  update public.billing_events set status = 'pending' where event_id = 'evt_h1';
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'pending again holds it');

  -- Paid: taken whatever the queue holds.
  perform dbtest.apply(c, dbtest.snapshot('sess_h1', 'pay_h1'));
  update public.billing_events set status = 'processed';
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a paid reservation is taken');
end $$;

-- The hold matches the same hints as the release function, and only those ----------------------------
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('h2'); p uuid := dbtest.mkprofile(u,'h2'); c uuid;
begin
  c := (dbtest.prepare(u, p, 'proAnnualEarly')->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_h2', 'https://pay.example/h2');
  perform dbtest.age(c);
  perform dbtest.event('evt_other', 'payment.succeeded', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_other'));
  perform dbtest.event('evt_ping', 'license_key.created', jsonb_build_object('session', 'sess_h2'));
  perform dbtest.assert(dbtest.counts(u, p) = 100, 'unrelated or non-payment events do not hold it');
  update public.billing_events set status = 'processed';

  perform dbtest.event('evt_s', 'refund.succeeded', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_h2'));
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a session match holds it');
  update public.billing_events set status = 'processed';

  update public.billing_checkouts set provider_subscription_id = 'sub_h2' where id = c;
  perform dbtest.event('evt_sub', 'subscription.active', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_unknown', 'subscription', 'sub_h2'));
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a subscription match holds it');
  update public.billing_events set status = 'processed';

  perform dbtest.event('evt_pay', 'dispute.opened', jsonb_build_object('checkout', null, 'session', null, 'payment', 'pay_unknown'));
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'an unattributable event received after the checkout holds it');
  update public.billing_events set received_at = now() - interval '3 hours';
  perform dbtest.assert(dbtest.counts(u, p) = 100, 'an unattributable event older than the checkout does not');
end $$;

-- Unchanged outputs: young reservations and claimed places -------------------------------------------
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('h3'); p uuid := dbtest.mkprofile(u,'h3'); v uuid := dbtest.mkuser('h3b'); q uuid := dbtest.mkprofile(v,'h3b');
  c uuid; d uuid;
begin
  c := (dbtest.prepare(u, p, 'proAnnualEarly')->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_h3', 'https://pay.example/h3');
  perform dbtest.event('evt_h3', 'payment.succeeded', jsonb_build_object('checkout', c::text));
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'a young reservation is taken with or without an event');
  update public.billing_events set status = 'processed';
  d := (dbtest.prepare(v, q, 'proAnnualEarly')->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(d, 'sess_h3b', 'https://pay.example/h3b');
  perform dbtest.apply(d, dbtest.snapshot('sess_h3b', 'pay_h3b'));
  perform dbtest.assert(dbtest.counts(v, q) = 98, 'a claimed place is taken');
  perform dbtest.age(c);
  perform dbtest.assert(dbtest.counts(u, p) = 99, 'only the expired unpaid one comes back');
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'free', 'account state plan is unchanged');
end $$;

do $$
declare f text;
begin
  foreach f in array array['private.billing_checkout_has_queued_event(uuid)', 'public.billing_release_founder_reservations()',
    'public.billing_early_places_left()', 'public.billing_account_state(uuid,uuid)'] loop
    perform dbtest.assert(not has_function_privilege('anon', f, 'execute'), f || ': anon cannot execute');
    perform dbtest.assert(not has_function_privilege('authenticated', f, 'execute'), f || ': authenticated cannot execute');
    perform dbtest.assert(has_function_privilege('service_role', f, 'execute'), f || ': service_role can execute');
    perform dbtest.assert((select prosecdef and proconfig = array['search_path=""'] from pg_proc where oid = f::regprocedure),
      f || ': security definer with an empty search_path');
  end loop;
end $$;

select dbtest.reset();
delete from public.billing_events;
update private.runtime_config set billing_environment = null where id;
drop schema dbtest cascade;
