-- 20261024000600: the public early-places count matches the account state and is service-role only.
\ir ../lib/billing-helpers.sql

select dbtest.reset();
do $$
declare u uuid := dbtest.mkuser('e1'); p uuid := dbtest.mkprofile(u,'e1'); r jsonb;
begin
  perform dbtest.assert(public.billing_early_places_left() = 100, 'all 100 places are open at the start');
  r := dbtest.prepare(u, p, 'proAnnualEarly');
  perform dbtest.assert(public.billing_early_places_left() = 99, 'a reservation takes one place');
  perform dbtest.assert(public.billing_early_places_left()::text = public.billing_account_state(u, p)->>'earlyRemaining',
    'the public count equals the account state count');
  perform dbtest.age((r->'checkout'->>'id')::uuid);
  perform dbtest.assert(public.billing_early_places_left() = 100, 'an expired unpaid reservation counts as open');
  perform dbtest.assert(to_regprocedure('public.billing_product_cents(text)') is null, 'the legacy price function is gone');
  perform dbtest.assert(not has_function_privilege('anon', 'public.billing_early_places_left()', 'execute'), 'anon cannot execute');
  perform dbtest.assert(not has_function_privilege('authenticated', 'public.billing_early_places_left()', 'execute'), 'authenticated cannot execute');
  perform dbtest.assert(has_function_privilege('service_role', 'public.billing_early_places_left()', 'execute'), 'service_role can execute');
end $$;

select dbtest.reset();
update private.runtime_config set billing_environment = null where id;
drop schema dbtest cascade;
