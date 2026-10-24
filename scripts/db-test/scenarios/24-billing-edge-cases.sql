-- 20261024001000: queued webhooks hold a reservation, one live plan per profile, deterministic checkout
-- lookup, and a smaller reconcile rotation. Also pins the unchanged policy that a refund keeps a claimed place.
\ir ../lib/billing-helpers.sql

create function dbtest.event(id text, kind text, hint jsonb) returns void language sql as $$
  select public.billing_receive_event(id, md5(id) || md5(id), kind, jsonb_build_object('type', kind) || hint)
$$;

-- A new user with one profile; returns the profile id and sets nothing else.
create function dbtest.solo(label text) returns table(uid uuid, pid uuid) language plpgsql as $$
begin
  uid := dbtest.mkuser(label); pid := dbtest.mkprofile(uid, label); return next;
end $$;

-- (i) a queued payment webhook keeps the early place ----------------------------------------------
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('x1'); p uuid := dbtest.mkprofile(u,'x1'); c uuid; r jsonb; slot_no int; v uuid;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  slot_no := (r->'checkout'->>'founder_slot')::int;
  perform public.billing_attach_checkout(c, 'sess_x1', 'https://pay.example/x1');
  perform dbtest.age(c);
  perform dbtest.event('evt_x1', 'payment.succeeded', jsonb_build_object('checkout', c::text, 'session', 'sess_x1'));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 0 and (r->>'expired')::int = 0, 'a queued event holds the reservation (got ' || r::text || ')');
  perform dbtest.assert((select checkout_id from public.founder_slots where founder_slots.slot = slot_no) = c, 'the place stays with the checkout');
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'ready', 'the checkout is not revoked');
  -- Preparing another checkout runs the release too and must not hand the place away.
  v := dbtest.mkuser('x1b');
  perform dbtest.prepare(v, dbtest.mkprofile(v, 'x1b'), 'proAnnualEarly');
  perform dbtest.assert((select checkout_id from public.founder_slots where founder_slots.slot = slot_no) = c, 'a later checkout does not take the held place');
  -- The payment is then processed, and the customer keeps the place.
  perform dbtest.apply(c, dbtest.snapshot('sess_x1', 'pay_x1'));
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is not null, 'the place is claimed once the payment lands');
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'pro', 'and the profile is pro');
end $$;

-- (ii) the hold matches by session and subscription, and by an unattributable payment-only event ---
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('x2'); p uuid := dbtest.mkprofile(u,'x2'); c uuid; r jsonb;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_x2', 'https://pay.example/x2');
  perform dbtest.age(c);
  -- An event for some other checkout does not hold it.
  perform dbtest.event('evt_other', 'payment.succeeded', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_other'));
  -- A non-billing event type does not hold it either.
  perform dbtest.event('evt_ping', 'license_key.created', jsonb_build_object('session', 'sess_x2'));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 1, 'unrelated or non-payment events do not hold it (got ' || r::text || ')');
end $$;

select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('x3'); p uuid := dbtest.mkprofile(u,'x3'); c uuid; r jsonb;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_x3', 'https://pay.example/x3');
  perform dbtest.age(c);
  -- Names only the session (no checkout id in the hint).
  perform dbtest.event('evt_s', 'payment.succeeded', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_x3'));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 0, 'a session match holds it');
  update public.billing_events set status = 'processed';
  -- Subscription only, after the first reconcile recorded the subscription id.
  update public.billing_checkouts set provider_subscription_id = 'sub_x3' where id = c;
  perform dbtest.event('evt_sub', 'subscription.active', jsonb_build_object('checkout', gen_random_uuid()::text, 'session', 'sess_unknown', 'subscription', 'sub_x3'));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 0, 'a subscription match holds it');
  update public.billing_events set status = 'processed';
  -- A payment-only hint (provider payment id, nothing else) received after the checkout could be anyone's.
  perform dbtest.event('evt_pay', 'payment.succeeded', jsonb_build_object('checkout', null, 'session', null, 'payment', 'pay_unknown'));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 0, 'an unattributable payment event holds it');
  -- Once dead-lettered it no longer holds, so the hold cannot last forever.
  update public.billing_events set status = 'dead' where event_id = 'evt_pay';
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'released')::int = 1, 'a dead event releases the hold (got ' || r::text || ')');
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'revoked', 'the checkout is then revoked');
end $$;

-- An unattributable event received before the checkout existed cannot belong to it.
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('x4'); p uuid := dbtest.mkprofile(u,'x4'); c uuid; r jsonb;
begin
  perform dbtest.event('evt_old', 'payment.succeeded', jsonb_build_object('checkout', null, 'session', null, 'payment', 'pay_old'));
  update public.billing_events set received_at = now() - interval '3 hours';
  r := dbtest.prepare(u, p, 'proMonthly');
  c := (r->'checkout'->>'id')::uuid;
  perform dbtest.age(c);
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'expired')::int = 1, 'an older queued event does not hold a newer checkout (got ' || r::text || ')');
  -- Without any events the unpaid early reservation still expires exactly as before (see scenario 23).
end $$;

-- (ii-b) a monthly checkout (no place) is held by its queued event too ---------------------------------
select dbtest.reset();
delete from public.billing_events;
do $$
declare u uuid := dbtest.mkuser('x5'); p uuid := dbtest.mkprofile(u,'x5'); c uuid; r jsonb;
begin
  r := dbtest.prepare(u, p, 'proMonthly');
  c := (r->'checkout'->>'id')::uuid;
  perform dbtest.age(c);
  perform dbtest.event('evt_m', 'payment.succeeded', jsonb_build_object('checkout', c::text));
  r := public.billing_release_founder_reservations();
  perform dbtest.assert((r->>'expired')::int = 0 and (select status from public.billing_checkouts where id = c) = 'creating',
    'a queued event also keeps a monthly checkout open (got ' || r::text || ')');
end $$;

-- (iii) one live plan per profile -------------------------------------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('y1'); p uuid := dbtest.mkprofile(u,'y1'); c uuid; r jsonb; msg text; before_n int;
  active text := 'PT409|This profile already has an active Pro plan. Cancel it before choosing a different plan.';
begin
  r := dbtest.prepare(u, p, 'proMonthly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_y1', 'https://pay.example/y1');
  -- Unpaid monthly checkout: choosing annual is still allowed (an abandoned tab must not lock the profile).
  r := dbtest.prepare(u, p, 'proAnnual');
  perform dbtest.assert((r->>'create')::boolean and r->'checkout'->>'product_key' = 'proAnnual', 'an unpaid monthly checkout does not block annual');
  update public.billing_checkouts set status = 'revoked' where id = (r->'checkout'->>'id')::uuid;

  perform dbtest.apply(c, dbtest.snapshot('sess_y1', 'pay_y1'));
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'pro', 'monthly is paid');
  select count(*) into before_n from public.billing_checkouts where profile_id = p;

  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnual')$f$, u, p));
  perform dbtest.assert(msg = active, 'a paid monthly blocks annual (got ' || msg || ')');
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly')$f$, u, p));
  perform dbtest.assert(msg = active, 'a paid monthly blocks early annual (got ' || msg || ')');
  perform dbtest.assert((select count(*) from public.billing_checkouts where profile_id = p) = before_n, 'no checkout row was added');
  perform dbtest.assert((select count(*) from public.founder_slots where user_id = u) = 0, 'no early place was reserved');
  -- Same plan again returns the existing paid checkout, as before.
  r := dbtest.prepare(u, p, 'proMonthly');
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c, 'same plan returns the existing checkout');
  -- Another profile of the same account is independent.
  r := (select dbtest.prepare(uid, pid, 'proAnnual') from dbtest.solo('y1o'));
  perform dbtest.assert((r->>'create')::boolean, 'another profile can buy annual');
  -- After the subscription is cancelled the profile can choose annual.
  perform dbtest.apply(c, jsonb_build_object('session','sess_y1','customer','cus_test','subscription','sub_sess_y1',
    'subscriptionStatus','cancelled','payments',jsonb_build_array(jsonb_build_object('paymentId','pay_y1','paid',false,
    'settled',true,'validFrom',now() - interval '31 days','validUntil',now() - interval '1 day'))));
  r := dbtest.prepare(u, p, 'proAnnual');
  perform dbtest.assert((r->>'create')::boolean and r->'checkout'->>'product_key' = 'proAnnual', 'a cancelled monthly no longer blocks annual');
end $$;

-- A paid annual blocks monthly, and a revoked never-subscribed row of the other plan is not revived next to it.
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('y2'); p uuid := dbtest.mkprofile(u,'y2'); k uuid := gen_random_uuid(); c uuid; a uuid; r jsonb; msg text;
  active text := 'PT409|This profile already has an active Pro plan. Cancel it before choosing a different plan.';
begin
  r := dbtest.prepare(u, p, 'proMonthly', k);
  c := (r->'checkout'->>'id')::uuid;
  perform dbtest.age(c);
  perform public.billing_release_founder_reservations();
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'revoked', 'the abandoned monthly expired');
  r := dbtest.prepare(u, p, 'proAnnual');
  a := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(a, 'sess_y2', 'https://pay.example/y2');
  perform dbtest.apply(a, dbtest.snapshot('sess_y2', 'pay_y2'));
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proMonthly')$f$, u, p));
  perform dbtest.assert(msg = active, 'a paid annual blocks a new monthly (got ' || msg || ')');
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proMonthly',%L)$f$, u, p, k));
  perform dbtest.assert(msg = active, 'the old monthly key is not revived beside a paid annual (got ' || msg || ')');
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'revoked', 'the old monthly row stays revoked');
end $$;

-- (iv) billing_find_checkout is deterministic ------------------------------------------------------
select dbtest.reset();
do $$
declare ub uuid := dbtest.mkuser('z1b'); ua uuid := dbtest.mkuser('z1a'); pb uuid := dbtest.mkprofile(ub,'z1b'); pa uuid := dbtest.mkprofile(ua,'z1a');
  b uuid; a uuid;
begin
  -- b is inserted first, so an unordered scan would return it first.
  b := (dbtest.prepare(ub, pb, 'proMonthly')->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(b, 'sess_b', 'https://pay.example/b');
  update public.billing_checkouts set provider_subscription_id = 'sub_b' where id = b;
  a := (dbtest.prepare(ua, pa, 'proMonthly')->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(a, 'sess_a', 'https://pay.example/a');
  update public.billing_checkouts set provider_session_history = provider_session_history || array['sess_b'] where id = a;
  perform dbtest.assert(public.billing_find_checkout(a, 'sess_b', 'sub_b')->>'id' = a::text, 'exact id wins over session and subscription');
  perform dbtest.assert(public.billing_find_checkout(null, 'sess_b', null)->>'id' = b::text, 'the current session wins over an earlier-session match');
  perform dbtest.assert(public.billing_find_checkout(null, 'sess_b', 'sub_b')->>'id' = b::text, 'session then subscription agree on b');
  perform dbtest.assert(public.billing_find_checkout(null, 'sess_a', 'sub_b')->>'id' = a::text, 'session wins over subscription');
  perform dbtest.assert(public.billing_find_checkout(null, null, 'sub_b')->>'id' = b::text, 'subscription alone finds b');
  perform dbtest.assert(public.billing_find_checkout(gen_random_uuid(), 'nope', 'nope') is null, 'no match returns null');
  perform dbtest.assert(public.billing_find_checkout() is null, 'no arguments returns null');
end $$;

-- (v) reconcile candidates -------------------------------------------------------------------------
select dbtest.reset();
do $$
declare id_old uuid; id_new uuid; id_pay uuid; id_live uuid; ids text[];
begin
  id_old := (select dbtest.prepare(uid, pid, 'proMonthly')->'checkout'->>'id' from dbtest.solo('c1a'))::uuid;
  id_new := (select dbtest.prepare(uid, pid, 'proMonthly')->'checkout'->>'id' from dbtest.solo('c1b'))::uuid;
  id_pay := (select dbtest.prepare(uid, pid, 'proMonthly')->'checkout'->>'id' from dbtest.solo('c1c'))::uuid;
  update public.billing_checkouts set status = 'revoked', created_at = now() - interval '40 days' where id = id_old;
  update public.billing_checkouts set status = 'revoked', created_at = now() - interval '5 days' where id = id_new;
  update public.billing_checkouts set status = 'revoked', created_at = now() - interval '40 days' where id = id_pay;
  insert into public.billing_payments(payment_id, checkout_id, paid) values ('pay_c1c', id_pay, false);
  select array_agg(value->>'id') into ids from jsonb_array_elements(public.billing_reconcile_candidates('test_mode'));
  perform dbtest.assert(not (id_old::text = any(ids)), 'a revoked, old, never-paid checkout is not re-checked');
  perform dbtest.assert(id_new::text = any(ids), 'a recently revoked checkout is re-checked');
  perform dbtest.assert(id_pay::text = any(ids), 'an old revoked checkout with a payment record is re-checked');
  update public.billing_checkouts set reconciled_at = now() where id in (id_new, id_pay);
  -- Live checkouts, however old, stay in rotation.
  id_live := (select dbtest.prepare(uid, pid, 'proMonthly')->'checkout'->>'id' from dbtest.solo('c1d'))::uuid;
  update public.billing_checkouts set created_at = now() - interval '90 days' where id = id_live;
  select array_agg(value->>'id') into ids from jsonb_array_elements(public.billing_reconcile_candidates('test_mode'));
  perform dbtest.assert(ids = array[id_live::text], 'only the live checkout is left to check (got ' || coalesce(ids::text, 'none') || ')');
  perform dbtest.assert(jsonb_array_length(public.billing_reconcile_candidates('live_mode')) = 0, 'other environments are not mixed in');
end $$;

-- (vi) unchanged: a refund does not recycle a claimed early place, and the privileges are intact ------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('f1'); p uuid := dbtest.mkprofile(u,'f1'); c uuid; r jsonb;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_f1', 'https://pay.example/f1');
  perform dbtest.apply(c, dbtest.snapshot('sess_f1', 'pay_f1'));
  perform dbtest.assert(public.billing_early_places_left() = 99, 'a paid early customer holds one place');
  perform dbtest.apply(c, dbtest.snapshot('sess_f1', 'pay_f1', true, false));
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is not null, 'a refund keeps the place claimed (documented policy)');
  perform dbtest.assert(public.billing_early_places_left() = 99, 'and the public count does not go back up');
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'free', 'the refunded profile is free');
end $$;

do $$
declare f text;
begin
  foreach f in array array['public.billing_find_checkout(uuid,text,text)', 'public.billing_release_founder_reservations()',
    'public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text)', 'public.billing_reconcile_candidates(text)'] loop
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
