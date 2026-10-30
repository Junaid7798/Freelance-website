-- 20261024000900: a handle held on the waitlist can only be taken by the account whose confirmed email holds it.
begin;

-- The saved draft only needs its id and username for these checks.
create function pg_temp.draft(payload text, handle text) returns jsonb language sql immutable as $fn$
  select jsonb_build_object('id', payload, 'username', handle)
$fn$;

do $$
declare holder uuid := gen_random_uuid(); other uuid := gen_random_uuid(); unconfirmed uuid := gen_random_uuid();
  pid uuid; held constant text := 'sol.sessions'; free constant text := 'plain';
begin
  insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data) values
    (holder, 'Holder@Example.com', now(), jsonb_build_object('flought_auth', jsonb_build_object(
      'version',1,'legacy_access',false,'verified_email','holder@example.com','verified_at',now()::text,
      'credential_secured',true,'needs_reverification',false))),
    (other, 'other@example.com', now(), '{}'), (unconfirmed, 'holder@example.com', null, '{}');
  insert into private.waitlist(email, audience, handle_reservation) values ('holder@example.com', 'musicians', held);

  -- Someone else cannot create a draft on the held handle.
  begin
    insert into public.profiles (payload_id, handle, owner_user_id, draft)
      values ('p-other', held, other, pg_temp.draft('p-other', held));
    raise exception 'FAIL: another account took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- An unconfirmed account with the holder's address is not the holder.
  begin
    insert into public.profiles (payload_id, handle, owner_user_id, draft)
      values ('p-unc', held, unconfirmed, pg_temp.draft('p-unc', held));
    raise exception 'FAIL: an unconfirmed account took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- A legacy browser-owned profile has no email and cannot take it either.
  begin
    insert into public.profiles (payload_id, handle, legacy_owner_hash, draft)
      values ('p-leg', held, repeat('a', 64), pg_temp.draft('p-leg', held));
    raise exception 'FAIL: a legacy profile took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- A rename onto the held handle is refused too.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-rename', free, other, pg_temp.draft('p-rename', free)) returning id into pid;
  begin
    update public.profiles set handle = held, draft = pg_temp.draft('p-rename', held) where id = pid;
    raise exception 'FAIL: a rename onto a held handle was accepted';
  exception when sqlstate 'PT409' then null; end;

  -- The holder (email compared case-insensitively, confirmed) can take it.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-holder', held, holder, pg_temp.draft('p-holder', held));

  -- Later saves of that profile that keep the handle are not re-checked against the list.
  update public.profiles set revision = revision + 1 where payload_id = 'p-holder';

  -- Unheld handles are unaffected.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-free', 'anyone', other, pg_temp.draft('p-free', 'anyone'));
end $$;

-- The trigger function is not callable by the public roles.
do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    execute format('set local role %I', r);
    begin
      perform private.enforce_waitlist_handle_hold();
      raise exception 'FAIL: % could call the trigger function', r;
    exception when insufficient_privilege then null; end;
    reset role;
  end loop;
end $$;

rollback;
