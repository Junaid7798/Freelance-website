create table private.auth_cutover_state (
  singleton boolean primary key default true check (singleton),
  cutover_at timestamptz not null default now(),
  finalized_at timestamptz
);
insert into private.auth_cutover_state(singleton) values (true);
alter table private.auth_cutover_state enable row level security;
revoke all on private.auth_cutover_state from public, anon, authenticated, service_role;

create function private.account_verified(p_user_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare account_email text; proof jsonb; proof_at timestamptz;
begin
  select lower(btrim(u.email)), u.raw_app_meta_data -> 'flought_auth'
    into account_email, proof from auth.users u
    where u.id = p_user_id and u.email_confirmed_at is not null;
  if not found or account_email is null or jsonb_typeof(proof) <> 'object'
    or proof -> 'version' is distinct from '1'::jsonb
    or jsonb_typeof(proof -> 'legacy_access') is distinct from 'boolean'
    or proof ->> 'verified_email' is distinct from account_email
    or proof -> 'credential_secured' is distinct from 'true'::jsonb
    or proof -> 'needs_reverification' is distinct from 'false'::jsonb
    or jsonb_typeof(proof -> 'verified_at') is distinct from 'string'
    or coalesce(proof ->> 'verified_at', '') = '' then
    return false;
  end if;
  begin
    proof_at := (proof ->> 'verified_at')::timestamptz;
  exception when others then
    return false;
  end;
  return coalesce(isfinite(proof_at) and proof_at <= now(), false);
end;
$$;
revoke all on function private.account_verified(uuid) from public, anon, authenticated;
grant execute on function private.account_verified(uuid) to service_role;

create function private.account_access_allowed(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.account_verified(p_user_id) or exists (
    select 1 from auth.users u where u.id = p_user_id
      and u.email_confirmed_at is not null
      and jsonb_typeof(u.raw_app_meta_data -> 'flought_auth') = 'object'
      and u.raw_app_meta_data #> '{flought_auth,version}' = '1'::jsonb
      and u.raw_app_meta_data #> '{flought_auth,legacy_access}' = 'true'::jsonb
  );
$$;
revoke all on function private.account_access_allowed(uuid) from public, anon, authenticated;
grant execute on function private.account_access_allowed(uuid) to service_role;

create function private.current_session_is_active(p_user_id uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare session_claim text := auth.jwt() ->> 'session_id'; session_uuid uuid;
begin
  if p_user_id is null or session_claim is null
    or session_claim !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  session_uuid := session_claim::uuid;
  return exists (select 1 from auth.sessions s where s.id = session_uuid
    and s.user_id = p_user_id and (s.not_after is null or s.not_after > now()));
end;
$$;
revoke all on function private.current_session_is_active(uuid) from public, anon, authenticated;
grant execute on function private.current_session_is_active(uuid) to service_role;

create function public.auth_cutover_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('cutover_at',cutover_at,'finalized_at',finalized_at)
    from private.auth_cutover_state where singleton;
$$;
revoke all on function public.auth_cutover_status() from public, anon, authenticated;
grant execute on function public.auth_cutover_status() to service_role;

create function public.finalize_auth_cutover() returns boolean
language plpgsql security definer set search_path = '' as $$
declare cutoff timestamptz;
begin
  select cutover_at into cutoff from private.auth_cutover_state where singleton for update;
  if exists (select 1 from auth.users u where u.created_at <= cutoff and u.email_confirmed_at is not null
    and not private.account_verified(u.id)
    and (jsonb_typeof(u.raw_app_meta_data -> 'flought_auth') is distinct from 'object'
      or u.raw_app_meta_data #> '{flought_auth,version}' is distinct from '1'::jsonb
      or u.raw_app_meta_data #> '{flought_auth,legacy_access}' is distinct from 'true'::jsonb)) then
    raise sqlstate 'PT409' using message = 'The complete pre-cutover account cohort must be marked first.';
  end if;
  update private.auth_cutover_state set finalized_at = coalesce(finalized_at, now()) where singleton;
  return true;
end;
$$;
revoke all on function public.finalize_auth_cutover() from public, anon, authenticated;
grant execute on function public.finalize_auth_cutover() to service_role;

create function public.auth_google_ready() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(exists (select 1 from private.auth_cutover_state where singleton and finalized_at is not null)
    and not exists (select 1 from auth.users u
      where u.email_confirmed_at is not null and not private.account_verified(u.id)), false);
$$;
revoke all on function public.auth_google_ready() from public, anon, authenticated;
grant execute on function public.auth_google_ready() to service_role;
