-- Retrying a revoked request key after a newer checkout for the same profile and product became
-- active must fail cleanly (PT409), not with a raw unique violation from billing_one_active_product.
\ir ../lib/billing-helpers.sql
select dbtest.reset();

-- A revived row would collide with a newer active checkout for the same profile and product.
do $$
declare u uuid := dbtest.mkuser('u2d'); p uuid := dbtest.mkprofile(u,'u2d'); k1 uuid := gen_random_uuid();
  r jsonb; c1 uuid; outcome text;
begin
  r := dbtest.prepare(u, p, 'proMonthly', k1);
  c1 := (r->'checkout'->>'id')::uuid;
  perform dbtest.age(c1);
  perform dbtest.prepare(u, p, 'proMonthly', gen_random_uuid());   -- revokes c1, creates c2
  begin
    r := dbtest.prepare(u, p, 'proMonthly', k1);
    raise notice 'revive-vs-newer-active: returned create=% status=%', r->>'create', r->'checkout'->>'status';
  exception when others then
    get stacked diagnostics outcome = returned_sqlstate;
    raise notice 'revive-vs-newer-active: raised %', outcome;
    perform dbtest.assert(outcome <> '23505', 'retrying a revoked key while a newer checkout is active must not surface a raw unique violation');
  end;
end $$;


select dbtest.reset();
update private.runtime_config set billing_environment = null where id;
drop schema dbtest cascade;
