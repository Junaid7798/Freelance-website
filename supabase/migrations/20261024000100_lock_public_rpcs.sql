-- H1/H2: lead capture and traffic ingest were callable with the public key, so anyone could
-- write subscribers and traffic directly and skip the app's rate limits. Both are only called
-- from server routes with the service key, so only service_role keeps EXECUTE.
revoke all on function public.capture_profile_lead(text, text) from public, anon, authenticated;
grant execute on function public.capture_profile_lead(text, text) to service_role;

revoke all on function public.ingest_traffic_event(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.ingest_traffic_event(text, text, text, text, text, text, text) to service_role;

-- Created by Supabase, not by this repo, so it may be absent on a fresh project.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
