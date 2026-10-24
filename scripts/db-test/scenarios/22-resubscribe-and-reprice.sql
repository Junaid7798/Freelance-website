-- Opus review of 20261024000400: a revived checkout must take the new product and amount, a customer who
-- cancelled must be able to subscribe again, and an early customer who lapsed falls back to the standard price.
\ir ../lib/billing-helpers.sql

create function dbtest.cancelled(session text, payment text) returns jsonb language sql as $$
  select jsonb_build_object('session', session, 'customer', 'cus_test', 'subscription', 'sub_' || session,
    'subscriptionStatus', 'cancelled', 'payments', jsonb_build_array(jsonb_build_object(
      'paymentId', payment, 'paid', false, 'settled', true,
      'validFrom', now() - interval '31 days', 'validUntil', now() - interval '1 day')))
$$;

-- (i) revival refreshes the provider product and the amount --------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('r1'); p uuid := dbtest.mkprofile(u,'r1'); k uuid := gen_random_uuid(); r jsonb; c uuid;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k);
  c := (r->'checkout'->>'id')::uuid;
  -- Production's two unpaid checkouts look like this: old product id, old amount.
  update public.billing_checkouts set provider_product_id = 'pdt_old', amount_cents = 599 where id = c;
  perform dbtest.age(c);
  perform public.billing_release_founder_reservations();
  r := dbtest.prepare(u, p, 'proMonthly', k);
  perform dbtest.assert((r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c, 'revived in place');
  perform dbtest.assert(r->'checkout'->>'provider_product_id' = 'pdt_test', 'revival takes the current provider product');
  perform dbtest.assert((r->'checkout'->>'amount_cents')::int = 600, 'revival takes the current amount');
end $$;

-- (ii) cancel, then subscribe again ----------------------------------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('r2'); p uuid := dbtest.mkprofile(u,'r2'); k uuid := gen_random_uuid(); r jsonb; c1 uuid; c2 uuid;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k);
  c1 := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c1, 'sess_a', 'https://pay.example/a');
  perform dbtest.apply(c1, dbtest.snapshot('sess_a', 'pay_a'));
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'pro', 'paid');
  perform dbtest.apply(c1, dbtest.cancelled('sess_a', 'pay_a'));
  perform dbtest.assert((select status from public.billing_checkouts where id = c1) = 'revoked', 'cancelled checkout is revoked');
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'free', 'cancelled customer is free');

  r := dbtest.prepare(u, p, 'proMonthly', k);
  c2 := (r->'checkout'->>'id')::uuid;
  perform dbtest.assert((r->>'create')::boolean, 'resubscribing opens a checkout');
  perform dbtest.assert(c2 <> c1, 'resubscribing uses a new checkout row');
  perform dbtest.assert(r->'checkout'->>'provider_subscription_id' is null, 'the new row has no subscription yet');
  perform dbtest.assert((select provider_subscription_id from public.billing_checkouts where id = c1) = 'sub_sess_a', 'the old row keeps its subscription');

  perform public.billing_attach_checkout(c2, 'sess_b', 'https://pay.example/b');
  perform dbtest.apply(c2, dbtest.snapshot('sess_b', 'pay_b'));
  perform dbtest.assert(public.billing_account_state(u, p)->>'plan' = 'pro', 'second subscription is pro');
  -- The same key again now finds the new row, not a second revival.
  r := dbtest.prepare(u, p, 'proMonthly', k);
  perform dbtest.assert(not (r->>'create')::boolean and (r->'checkout'->>'id')::uuid = c2, 'the key resolves to the newest checkout');
end $$;

-- (iii) a lapsed early customer is offered the standard price, not a dead checkout ----------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('r3'); p uuid := dbtest.mkprofile(u,'r3'); k uuid := gen_random_uuid(); r jsonb; c uuid; msg text;
begin
  r := dbtest.prepare(u, p, 'proAnnualEarly', k);
  c := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(c, 'sess_e', 'https://pay.example/e');
  perform dbtest.apply(c, dbtest.snapshot('sess_e', 'pay_e'));
  perform dbtest.assert((select claimed_at from public.founder_slots where checkout_id = c) is not null, 'slot claimed');
  perform dbtest.apply(c, dbtest.cancelled('sess_e', 'pay_e'));

  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly',%L)$f$, u, p, k));
  perform dbtest.assert(msg = 'PT409|The early-customer price is sold out.', 'lapsed early key: fall back to standard (got ' || msg || ')');
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proAnnualEarly')$f$, u, p));
  perform dbtest.assert(msg = 'PT409|The early-customer price is sold out.', 'lapsed early new key: fall back to standard (got ' || msg || ')');
  r := dbtest.prepare(u, p, 'proAnnual');
  perform dbtest.assert((r->>'create')::boolean and r->'checkout'->>'product_key' = 'proAnnual', 'standard annual opens');
  perform dbtest.assert((select claimed_at from public.founder_slots where user_id = u) is not null, 'the slot stays claimed');
end $$;

-- (iv) a second profile of one account buys with its own key ---------------------------------------
select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('r4'); a uuid := dbtest.mkprofile(u,'r4a'); b uuid := dbtest.mkprofile(u,'r4b');
  k uuid := gen_random_uuid(); r jsonb; msg text; ca uuid;
begin
  ca := (dbtest.prepare(u, a, 'proMonthly', k)->'checkout'->>'id')::uuid;
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proMonthly',%L)$f$, u, b, k));
  perform dbtest.assert(msg like 'PT409|%', 'one key cannot serve two profiles (got ' || msg || ')');
  -- While the first checkout is fresh the account has one pending checkout per product.
  msg := dbtest.fails(format($f$select dbtest.prepare(%L,%L,'proMonthly')$f$, u, b));
  perform dbtest.assert(msg = 'PT409|You already have a pending checkout for this product on another profile.', 'pending elsewhere (got ' || msg || ')');
  perform dbtest.age(ca);
  r := dbtest.prepare(u, b, 'proMonthly', gen_random_uuid());
  perform dbtest.assert((r->>'create')::boolean, 'the second profile opens its own checkout with its own key');
end $$;

select dbtest.reset();
update private.runtime_config set billing_environment = null where id;
drop schema dbtest cascade;
