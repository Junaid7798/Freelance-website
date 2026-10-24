-- 20261024000700: the waitlist table is private and capture_waitlist is for the service role only.
begin;

-- The public roles cannot run the function or read the table.
do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    execute format('set local role %I', r);
    begin
      perform public.capture_waitlist('a@example.com', 'musicians');
      raise exception 'FAIL: % could execute capture_waitlist', r;
    exception when insufficient_privilege then null; end;
    begin
      perform 1 from private.waitlist;
      raise exception 'FAIL: % could read private.waitlist', r;
    exception when insufficient_privilege then null; end;
    reset role;
  end loop;
end $$;

-- The table keeps row level security with no policies.
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'private.waitlist'::regclass) then
    raise exception 'FAIL: private.waitlist must have row level security enabled';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'waitlist') then
    raise exception 'FAIL: private.waitlist must have no policies';
  end if;
end $$;

set local role service_role;
do $$
declare uid uuid := gen_random_uuid(); n integer;
begin
  -- A new address is stored lower-cased and trimmed.
  perform public.capture_waitlist('  Fan@Example.COM ', 'musicians');
  reset role; select count(*) into n from private.waitlist where email = 'fan@example.com' and audience = 'musicians'; set local role service_role;
  if n <> 1 then raise exception 'FAIL: expected one normalized row, got %', n; end if;

  -- A duplicate is accepted silently and changes nothing (audience and source stay as first stored).
  perform public.capture_waitlist('fan@example.com', 'influencers', null, 'again');
  reset role; select count(*) into n from private.waitlist where email = 'fan@example.com' and audience = 'musicians' and source is null; set local role service_role;
  if n <> 1 then raise exception 'FAIL: a duplicate must not change or add a row'; end if;
  reset role; select count(*) into n from private.waitlist; set local role service_role;
  if n <> 1 then raise exception 'FAIL: duplicate added a row, got %', n; end if;

  -- A later visit can add the handle the first visit left out; the holder repeating it is fine.
  perform public.capture_waitlist('fan@example.com', 'musicians', '@Sol.Sessions');
  perform public.capture_waitlist('fan@example.com', 'musicians', 'sol.sessions');
  reset role; select count(*) into n from private.waitlist where email = 'fan@example.com' and handle_reservation = 'sol.sessions'; set local role service_role;
  if n <> 1 then raise exception 'FAIL: handle reservation was not stored once'; end if;

  -- One reservation per handle across rows.
  begin
    perform public.capture_waitlist('other@example.com', 'visual-makers', 'SOL.sessions');
    raise exception 'FAIL: a held handle should be refused';
  exception when sqlstate 'PT409' then null; end;
  reset role; select count(*) into n from private.waitlist where email = 'other@example.com'; set local role service_role;
  if n <> 0 then raise exception 'FAIL: a refused reservation must not store the address'; end if;

  -- A handle a profile already uses is refused.
  reset role;
  insert into auth.users (id, email, email_confirmed_at) values (uid, 'owner@example.com', now());
  insert into public.profiles (payload_id, handle, owner_user_id, draft)
    values ('p-taken', 'alexrivera', uid, jsonb_build_object('id', 'p-taken', 'username', 'alexrivera'));
  set local role service_role;
  begin
    perform public.capture_waitlist('third@example.com', 'influencers', 'alexrivera');
    raise exception 'FAIL: a handle used by a profile should be refused';
  exception when sqlstate 'PT409' then null; end;

  -- Bad email, audience and handle are refused with 400-class errors.
  foreach n in array array[1,2,3,4,5,6] loop
    begin
      if n = 1 then perform public.capture_waitlist('nobody', 'musicians');
      elsif n = 2 then perform public.capture_waitlist(null, 'musicians');
      elsif n = 3 then perform public.capture_waitlist('a b@example.com', 'musicians');
      elsif n = 4 then perform public.capture_waitlist('x@example.com', 'everyone');
      elsif n = 5 then perform public.capture_waitlist('x@example.com', null);
      else perform public.capture_waitlist('x@example.com', 'musicians', 'studio');
      end if;
      raise exception 'FAIL: bad input case % was accepted', n;
    exception when sqlstate 'PT400' then null; end;
  end loop;
  begin
    perform public.capture_waitlist('x@example.com', 'musicians', 'for');
    raise exception 'FAIL: the route handle for was accepted';
  exception when sqlstate 'PT400' then null; end;
  begin
    perform public.capture_waitlist('x@example.com', 'musicians', 'has space');
    raise exception 'FAIL: a malformed handle was accepted';
  exception when sqlstate 'PT400' then null; end;

  -- The audience constraint also holds below the function.
  reset role;
  begin
    insert into private.waitlist(email, audience) values ('raw@example.com', 'pirates');
    raise exception 'FAIL: the table accepted an unknown audience';
  exception when check_violation then null; end;
  set local role service_role;

  -- Only the good rows exist.
  reset role; select count(*) into n from private.waitlist; set local role service_role;
  if n <> 1 then raise exception 'FAIL: expected exactly one stored row, got %', n; end if;
end $$;
reset role;

rollback;
