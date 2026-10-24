-- 20261024000900: a handle held on the waitlist can only be taken by the account whose confirmed email holds it.
begin;

do $$
declare holder uuid := gen_random_uuid(); other uuid := gen_random_uuid(); unconfirmed uuid := gen_random_uuid();
  pid uuid;
begin
  insert into auth.users (id, email, email_confirmed_at) values
    (holder, 'Holder@Example.com', now()), (other, 'other@example.com', now()), (unconfirmed, 'holder@example.com', null);
  insert into private.waitlist(email, audience, handle_reservation) values ('holder@example.com', 'musicians', 'sol.sessions');

  -- Someone else cannot create a draft on the held handle.
  begin
    insert into public.profiles (payload_id, handle, owner_user_id, draft)
      values ('p-other', 'sol.sessions', other, jsonb_build_object('id', 'p-other', 'username', 'sol.sessions'));
    raise exception 'FAIL: another account took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- An unconfirmed account with the holder's address is not the holder.
  begin
    insert into public.profiles (payload_id, handle, owner_user_id, draft)
      values ('p-unc', 'sol.sessions', unconfirmed, jsonb_build_object('id', 'p-unc', 'username', 'sol.sessions'));
    raise exception 'FAIL: an unconfirmed account took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- A legacy browser-owned profile has no email and cannot take it either.
  begin
    insert into public.profiles (payload_id, handle, legacy_owner_hash, draft)
      values ('p-leg', 'sol.sessions', repeat('a', 64), jsonb_build_object('id', 'p-leg', 'username', 'sol.sessions'));
    raise exception 'FAIL: a legacy profile took a held handle';
  exception when sqlstate 'PT409' then null; end;

  -- A rename onto the held handle is refused too.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-rename', 'plain', other, jsonb_build_object('id', 'p-rename', 'username', 'plain')) returning id into pid;
  begin
    update public.profiles set handle = 'sol.sessions', draft = jsonb_build_object('id', 'p-rename', 'username', 'sol.sessions') where id = pid;
    raise exception 'FAIL: a rename onto a held handle was accepted';
  exception when sqlstate 'PT409' then null; end;

  -- The holder (email compared case-insensitively, confirmed) can take it.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-holder', 'sol.sessions', holder, jsonb_build_object('id', 'p-holder', 'username', 'sol.sessions'));

  -- Later saves of that profile that keep the handle are not re-checked against the list.
  update public.profiles set revision = revision + 1 where payload_id = 'p-holder';

  -- Unheld handles are unaffected.
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-free', 'anyone', other, jsonb_build_object('id', 'p-free', 'username', 'anyone'));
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
