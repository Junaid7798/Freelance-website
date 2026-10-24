-- Billing checkout lifecycle (20261024000400_two_plans_checkout_lifecycle.sql and the migrations it
-- replaces): amounts, H4 stale-checkout expiry and revival, M3 old-session payments, the 100-slot
-- early-customer cap, annual/early deduplication and slot ownership.
-- Sections commit (now() must advance between statements that age rows), so every section starts from
-- dbtest.reset() and the scenario finishes by deleting everything it created.

\ir ../lib/billing-helpers.sql

-- (i) amounts and products -----------------------------------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('u1'); p1 uuid := dbtest.mkprofile(u,'u1a'); p2 uuid := dbtest.mkprofile(u,'u1b');
  p3 uuid := dbtest.mkprofile(u,'u1c'); p4 uuid := dbtest.mkprofile(u,'u1d'); r jsonb;
begin
  -- Wrong amount for each live product, and the retired products at their old prices.
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'proMonthly',gen_random_uuid(),'x',599,'test_mode')$f$, u, p4)) like 'PT400|%', 'monthly 599 rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'proAnnual',gen_random_uuid(),'x',4900,'test_mode')$f$, u, p4)) like 'PT400|%', 'annual 4900 rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'proAnnualEarly',gen_random_uuid(),'x',4800,'test_mode')$f$, u, p4)) like 'PT400|%', 'early at the standard price rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'founderLifetime',gen_random_uuid(),'x',9900,'test_mode')$f$, u, p4)) like 'PT400|%', 'founderLifetime rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'lifetime',gen_random_uuid(),'x',19900,'test_mode')$f$, u, p4)) like 'PT400|%', 'lifetime rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'proMonthly',gen_random_uuid(),'x',600,'live_mode')$f$, u, p4)) like 'PT503|%', 'environment mismatch rejected');
  perform dbtest.assert(dbtest.fails(format($f$select public.billing_prepare_checkout(%L,%L,'proMonthly',gen_random_uuid(),'x',600,'test_mode')$f$, dbtest.mkuser('u1-unconfirmed', false), p4)) like 'PT403|%', 'unconfirmed account rejected');

  r := dbtest.prepare(u, p1, 'proMonthly');
  perform dbtest.assert((r->>'create')::boolean and (r->'checkout'->>'amount_cents')::int = 600, 'proMonthly 600 accepted');
  r := dbtest.prepare(u, p2, 'proAnnual');
  perform dbtest.assert((r->>'create')::boolean and (r->'checkout'->>'amount_cents')::int = 4800, 'proAnnual 4800 accepted');
  r := dbtest.prepare(u, p3, 'proAnnualEarly');
  perform dbtest.assert((r->>'create')::boolean and (r->'checkout'->>'amount_cents')::int = 3600, 'proAnnualEarly 3600 accepted');
  perform dbtest.assert((select count(*) from public.founder_slots where user_id = u) = 1, 'early checkout reserved one slot');
end $$;

-- (ii) H4: stale unpaid checkouts expire and no longer lock the product ---------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('u2'); p uuid := dbtest.mkprofile(u,'u2'); k1 uuid := gen_random_uuid();
  k2 uuid := gen_random_uuid(); r jsonb; c1 uuid; c2 uuid;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k1);
  c1 := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c1, 'sess_c1', 'https://pay.example/c1');
  perform dbtest.assert((select status from public.billing_checkouts where id = c1) = 'ready', 'attach moves creating to ready');
  -- A repeat inside the hour returns the same checkout.
  r := dbtest.prepare(u, p, 'proMonthly', gen_random_uuid());
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c1, 'fresh checkout is reused');

  perform dbtest.age(c1);
  r := dbtest.prepare(u, p, 'proMonthly', k2);
  c2 := (r->'checkout'->>'id')::uuid;
  perform dbtest.assert((r->>'create')::boolean, 'stale checkout: new request key creates');
  perform dbtest.assert(c2 <> c1, 'stale checkout: a different checkout id');
  perform dbtest.assert((select status from public.billing_checkouts where id = c1) = 'revoked', 'stale checkout is revoked');
end $$;

do $$
declare u uuid := dbtest.mkuser('u2b'); p uuid := dbtest.mkprofile(u,'u2b'); r jsonb; c uuid;
begin
  r := dbtest.prepare(u, p, 'proMonthly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_paid', 'https://pay.example/paid');
  insert into public.billing_payments(payment_id, checkout_id, paid, starts_at, ends_at)
    values ('pay_stale_paid', c, true, now() - interval '1 day', now() + interval '29 days');
  perform dbtest.age(c);
  r := dbtest.prepare(u, p, 'proMonthly', gen_random_uuid());
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c, 'stale checkout with a paid payment is returned, not replaced');
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'ready', 'stale checkout with a paid payment is not revoked');
end $$;

-- Revival: the same request key after revocation reopens the row.
do $$
declare u uuid := dbtest.mkuser('u2c'); p uuid := dbtest.mkprofile(u,'u2c'); k uuid := gen_random_uuid(); r jsonb; c uuid;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k);
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_old', 'https://pay.example/old');
  perform dbtest.age(c);
  perform dbtest.assert((public.billing_release_founder_reservations()->>'expired')::int >= 1, 'release reports an expired checkout');
  perform dbtest.assert((select status from public.billing_checkouts where id = c) = 'revoked', 'release revoked the stale checkout');

  r := dbtest.prepare(u, p, 'proMonthly', k);
  perform dbtest.assert((r->>'create')::boolean, 'same key after revocation: create = true');
  perform dbtest.assert((r->'checkout'->>'id')::uuid = c, 'same key after revocation: same row');
  perform dbtest.assert(r->'checkout'->>'status' = 'creating', 'revived row is creating');
  perform dbtest.assert(r->'checkout'->>'provider_session_id' is null, 'revived row has no current session');
  perform dbtest.assert(r->'checkout'->'provider_session_history' ? 'sess_old', 'revived row keeps its session history');
end $$;

-- (iii) M3: a payment on an earlier session of a revived checkout --------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('u3'); p uuid := dbtest.mkprofile(u,'u3'); k uuid := gen_random_uuid();
  r jsonb; c uuid; entry public.billing_checkouts%rowtype;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k);
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_old', 'https://pay.example/old');
  perform dbtest.age(c);
  perform public.billing_release_founder_reservations();
  r := dbtest.prepare(u, p, 'proMonthly', k);                      -- revived, detached
  perform dbtest.assert(r->'checkout'->>'provider_session_id' is null, 'revived checkout is detached');

  -- The webhook for the old session still finds the checkout.
  perform dbtest.assert((public.billing_find_checkout(p_session => 'sess_old')->>'id')::uuid = c, 'find_checkout resolves an earlier session');
  perform dbtest.assert(public.billing_find_checkout(p_session => 'sess_unknown') is null, 'find_checkout returns nothing for an unknown session');

  -- Applying the old-session payment upgrades the profile but leaves the checkout detached.
  perform dbtest.apply(c, dbtest.snapshot('sess_old', 'pay_old'));
  select * into entry from public.billing_checkouts where id = c;
  perform dbtest.assert(entry.provider_session_id is null, 'old-session payment does not overwrite provider_session_id');
  perform dbtest.assert(entry.status = 'paid', 'old-session payment marks the checkout paid');
  perform dbtest.assert((select tier || '/' || status from public.profile_entitlements where profile_id = p) = 'pro/active', 'entitlement is pro/active');
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'pro', 'account state reports pro');

  -- The new session can still be attached afterwards.
  perform public.billing_attach_checkout(c, 'sess_new', 'https://pay.example/new');
  select * into entry from public.billing_checkouts where id = c;
  perform dbtest.assert(entry.provider_session_id = 'sess_new', 'new session attached after the old-session payment');
  perform dbtest.assert(entry.provider_session_history @> array['sess_old','sess_new'], 'history lists both sessions');

  -- With the new session current, another old-session snapshot still does not move it.
  perform dbtest.apply(c, dbtest.snapshot('sess_old', 'pay_old_2'));
  perform dbtest.assert((select provider_session_id from public.billing_checkouts where id = c) = 'sess_new', 'current session survives a later old-session snapshot');
end $$;

-- (iv) early-customer cap ------------------------------------------------------------------
select dbtest.reset();
do $$
declare i integer; u uuid; p uuid; r jsonb; first_user uuid; first_profile uuid; msg text;
begin
  for i in 1..100 loop
    u := dbtest.mkuser('early' || i);
    p := dbtest.mkprofile(u, 'early' || i);
    if i = 1 then first_user := u; first_profile := p; end if;
    r := dbtest.prepare(u, p, 'proAnnualEarly');
    perform dbtest.assert((r->>'create')::boolean, 'early reservation ' || i);
  end loop;
  perform dbtest.assert((select count(*) from public.founder_slots where user_id is not null) = 100, '100 reservations held');

  u := dbtest.mkuser('early101');
  p := dbtest.mkprofile(u, 'early101');
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly')$f$, u, p));
  perform dbtest.assert(msg = 'PT409|The early-customer price is sold out.', 'the 101st raises sold out (got ' || msg || ')');
  perform dbtest.assert(public.billing_account_state(first_user, first_profile)->>'earlyRemaining' = '0', 'earlyRemaining is 0 when full');
end $$;

do $$
declare u uuid := (select id from auth.users where email = 'early101@dbtest.invalid');
  p uuid := (select id from public.profiles where handle = 'dbtest-early101');
  other_user uuid := (select id from auth.users where email = 'early1@dbtest.invalid');
  other_profile uuid := (select id from public.profiles where handle = 'dbtest-early1');
  victim uuid := (select checkout_id from public.founder_slots where user_id = other_user);
  r jsonb; released jsonb;
begin
  perform dbtest.age(victim);
  perform dbtest.assert(public.billing_account_state(other_user, other_profile)->>'earlyRemaining' = '1', 'an aged unpaid reservation counts as available');
  released := public.billing_release_founder_reservations();
  perform dbtest.assert((released->>'released')::int = 1, 'release freed one slot (got ' || released::text || ')');
  perform dbtest.assert((select count(*) from public.founder_slots where user_id is null) = 1, 'one slot is free in the table');
  perform dbtest.assert(public.billing_account_state(other_user, other_profile)->>'earlyRemaining' = '1', 'earlyRemaining is 1 after release');
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  perform dbtest.assert((r->>'create')::boolean, 'the freed slot can be reserved by the 101st user');
  perform dbtest.assert(public.billing_account_state(other_user, other_profile)->>'earlyRemaining' = '0', 'earlyRemaining is 0 again');
end $$;

-- A paid early checkout claims its slot and keeps it.
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('claim'); p uuid := dbtest.mkprofile(u,'claim'); r jsonb; c uuid;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_early', 'https://pay.example/early');
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is null, 'reservation is not claimed before payment');
  perform dbtest.apply(c, dbtest.snapshot('sess_early', 'pay_early', settled => false, paid => false));
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is null, 'unpaid receipt does not claim the slot');
  perform dbtest.apply(c, dbtest.snapshot('sess_early', 'pay_early'));
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is not null, 'settled paid receipt claims the slot');
  perform dbtest.age(c);
  perform public.billing_release_founder_reservations();
  perform dbtest.assert((select user_id from public.founder_slots where checkout_id = c) = u, 'a claimed slot is never released');
  perform dbtest.assert(public.billing_account_state(u, p)->>'earlyRemaining' = '99', 'claimed slot is not counted as remaining');
end $$;

-- (v) annual and early annual are one product per profile ------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('v1'); p uuid := dbtest.mkprofile(u,'v1'); w uuid := dbtest.mkuser('v2'); q uuid := dbtest.mkprofile(w,'v2');
  r jsonb; c uuid;
begin
  r := dbtest.prepare(u, p, 'proAnnual');
  c := (r->'checkout'->>'id')::uuid;
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c, 'early request returns the active annual checkout');
  perform dbtest.assert((select count(*) from public.founder_slots where user_id = u) = 0, 'no early slot is reserved in that case');

  r := dbtest.prepare(w, q, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  r := dbtest.prepare(w, q, 'proAnnual');
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c, 'annual request returns the active early checkout');
  perform dbtest.assert((select count(*) from public.billing_checkouts where profile_id = q) = 1, 'still one checkout for the profile');
end $$;

-- (vi) one early slot per account, bound to its profile -------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('x1'); pa uuid := dbtest.mkprofile(u,'x1a'); pb uuid := dbtest.mkprofile(u,'x1b');
  r jsonb; c uuid; msg text;
begin
  r := dbtest.prepare(u, pa, 'proAnnualEarly');
  c := (r->'checkout'->>'id')::uuid;
  -- While the first checkout is fresh, the pending-checkout rule answers first.
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly')$f$, u, pb));
  perform dbtest.assert(msg like 'PT409|%', 'second profile is refused while the first is pending (got ' || msg || ')');
  -- Once the first is paid, the slot ownership rule answers.
  perform public.billing_attach_checkout(c, 'sess_x', 'https://pay.example/x');
  perform dbtest.apply(c, dbtest.snapshot('sess_x', 'pay_x'));
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly')$f$, u, pb));
  perform dbtest.assert(msg = 'PT409|The early-customer price belongs to another profile of your account.', 'slot belongs to the first profile (got ' || msg || ')');
end $$;

select dbtest.reset();
update private.runtime_config set billing_environment = null where id;
drop schema dbtest cascade;
