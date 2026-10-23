-- 20261024000100_lock_public_rpcs: lead capture, traffic ingest and rls_auto_enable are not callable
-- with the public key. get_published_profile stays public. Runs in one transaction and rolls back.
begin;

do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    execute format('set local role %I', r);
    begin
      perform public.capture_profile_lead('nobody', 'a@example.com');
      raise exception 'FAIL: % could execute capture_profile_lead', r;
    exception when insufficient_privilege then null; end;
    begin
      perform public.ingest_traffic_event('nobody','page_view',null,'0123456789abcdef0123',null,null,null);
      raise exception 'FAIL: % could execute ingest_traffic_event', r;
    exception when insufficient_privilege then null; end;
    begin
      perform public.rls_auto_enable();
      raise exception 'FAIL: % could execute rls_auto_enable', r;
    exception when insufficient_privilege then null; end;
    reset role;
  end loop;
end $$;

-- service_role keeps EXECUTE: it gets past the privilege check and fails (or not) inside the function body.
set local role service_role;
do $$
begin
  begin
    perform public.capture_profile_lead('nobody', 'a@example.com');
    raise exception 'FAIL: expected PT404 for an unpublished handle';
  exception when sqlstate 'PT404' then null; end;
  begin
    perform public.ingest_traffic_event('nobody','page_view',null,'0123456789abcdef0123',null,null,null);
  exception when insufficient_privilege then
    raise exception 'FAIL: service_role was denied ingest_traffic_event';
  when others then null; -- any non-privilege outcome means EXECUTE worked
  end;
end $$;
reset role;

-- The public read path must stay open to anon.
set local role anon;
do $$
begin
  perform public.get_published_profile('nobody');
exception when insufficient_privilege then
  raise exception 'FAIL: anon was denied get_published_profile';
end $$;
reset role;

rollback;
