-- Shared helpers for the billing scenarios (included with ir). Creates schema dbtest.
drop schema if exists dbtest cascade;
create schema dbtest;

create function dbtest.assert(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'ASSERT FAILED: %', what; end if;
end $$;

-- Remove everything these scenarios create, including slot reservations.
create function dbtest.reset() returns void language plpgsql as $$
begin
  update public.founder_slots set user_id = null, profile_id = null, checkout_id = null,
    reserved_at = null, claimed_at = null;
  delete from public.billing_payments;
  delete from public.billing_checkouts;
  delete from public.profile_entitlements;
  delete from public.profiles where handle like 'dbtest-%';
  delete from auth.users where email like '%@dbtest.invalid';
  update private.runtime_config set billing_environment = 'test_mode' where id;
end $$;

create function dbtest.mkuser(label text, confirmed boolean default true) returns uuid language plpgsql as $$
declare uid uuid;
begin
  insert into auth.users(email, email_confirmed_at, raw_app_meta_data)
    values (label || '@dbtest.invalid', case when confirmed then now() end,
      jsonb_build_object('flought_auth', jsonb_build_object(
        'version',1,'legacy_access',false,'verified_email',lower(label || '@dbtest.invalid'),
        'verified_at',now()::text,'credential_secured',true,'needs_reverification',false))) returning id into uid;
  return uid;
end $$;

create function dbtest.mkprofile(uid uuid, label text) returns uuid language plpgsql as $$
declare pid uuid; handle text := 'dbtest-' || label;
begin
  insert into public.profiles(payload_id, handle, owner_user_id, draft)
    values ('payload-' || label, handle, uid, jsonb_build_object('id','payload-' || label,'username',handle))
    returning id into pid;
  return pid;
end $$;

create function dbtest.amount(product text) returns integer language sql immutable as $$
  select case product when 'proMonthly' then 600 when 'proAnnual' then 4800 when 'proAnnualEarly' then 3600
    when 'founderLifetime' then 9900 when 'lifetime' then 19900 else 1 end
$$;

create function dbtest.prepare(uid uuid, pid uuid, product text, key uuid default gen_random_uuid())
returns jsonb language sql as $$
  select public.billing_prepare_checkout(uid, pid, product, key, 'pdt_test', dbtest.amount(product), 'test_mode')
$$;

-- Returns 'SQLSTATE|message' for a statement that is expected to fail, or raises when it succeeds.
create function dbtest.fails(stmt text) returns text language plpgsql as $$
declare st text; msg text;
begin
  begin
    execute stmt;
  exception when others then
    get stacked diagnostics st = returned_sqlstate, msg = message_text;
    return st || '|' || msg;
  end;
  raise exception 'ASSERT FAILED: statement should have failed: %', stmt;
end $$;

create function dbtest.age(checkout uuid, minutes integer default 61) returns void language sql as $$
  update public.billing_checkouts set created_at = now() - make_interval(mins => minutes) where id = checkout
$$;

create function dbtest.snapshot(session text, payment text, settled boolean default true, paid boolean default true)
returns jsonb language sql as $$
  select jsonb_build_object('session', session, 'customer', 'cus_test', 'subscription', 'sub_' || session,
    'subscriptionStatus', 'active', 'payments', jsonb_build_array(jsonb_build_object(
      'paymentId', payment, 'paid', paid, 'settled', settled,
      'validFrom', now() - interval '1 day', 'validUntil', now() + interval '30 days')))
$$;

-- Lock then apply, as the reconcile route does.
create function dbtest.apply(checkout uuid, snapshot jsonb) returns void language plpgsql as $$
declare token uuid := gen_random_uuid();
begin
  perform public.billing_lock_checkout(checkout, token);
  perform public.billing_apply_snapshot(checkout, token, snapshot);
end $$;

