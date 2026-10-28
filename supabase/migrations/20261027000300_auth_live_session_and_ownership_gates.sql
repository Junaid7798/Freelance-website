create function public.auth_email_state(p_email text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare normalized_email text := lower(btrim(p_email));
begin
  if normalized_email is null or normalized_email = '' then
    raise sqlstate 'PT400' using message = 'A valid email address is required.';
  end if;
  if exists (select 1 from auth.users u where lower(btrim(u.email)) = normalized_email
      and u.email_confirmed_at is not null) then return 'confirmed'; end if;
  if exists (select 1 from auth.users u where lower(btrim(u.email)) = normalized_email) then return 'unconfirmed'; end if;
  return 'new';
end;
$$;
revoke all on function public.auth_email_state(text) from public, anon, authenticated;
grant execute on function public.auth_email_state(text) to service_role;

create function public.auth_session_is_active(p_user_id uuid, p_session_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(exists (select 1 from auth.sessions s
    where s.id = p_session_id and s.user_id = p_user_id
      and (s.not_after is null or s.not_after > now())), false);
$$;
revoke all on function public.auth_session_is_active(uuid,uuid) from public, anon, authenticated;
grant execute on function public.auth_session_is_active(uuid,uuid) to service_role;

create or replace function private.confirmed_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare actor_id uuid := auth.uid();
begin
  if actor_id is null or not private.current_session_is_active(actor_id)
    or not private.account_access_allowed(actor_id) then
    raise sqlstate 'PT401' using message = 'Confirm your email and sign in to continue.';
  end if;
  return actor_id;
end;
$$;
revoke all on function private.confirmed_user() from public, anon, authenticated;
grant execute on function private.confirmed_user() to authenticated;

create or replace function private.assert_confirmed_user(p_user_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_user_id is null or not private.account_access_allowed(p_user_id) then
    raise sqlstate 'PT401' using message = 'Confirm your email and sign in to continue.';
  end if;
end;
$$;
revoke all on function private.assert_confirmed_user(uuid) from public, anon, authenticated;
grant execute on function private.assert_confirmed_user(uuid) to service_role;

create or replace function public.can_read_profile_media(p_object_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile_assets a where a.object_path = p_object_path
    and ((a.owner_user_id = auth.uid() and private.account_access_allowed(auth.uid())
      and private.current_session_is_active(auth.uid())) or exists (
      select 1 from public.published_profile_assets r where r.asset_id = a.id
    )));
$$;
revoke all on function public.can_read_profile_media(text) from public, anon, authenticated;
grant execute on function public.can_read_profile_media(text) to anon, authenticated, service_role;

create or replace function public.claim_legacy_profiles(p_user_id uuid,p_legacy_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare previous_claim private.legacy_claim_history%rowtype; profile_count integer; asset_count integer;
begin
  if p_user_id is null or not private.account_verified(p_user_id) then
    raise sqlstate 'PT401' using message = 'Verify your email and secure your account before claiming browser profiles.';
  end if;
  if p_legacy_hash is null or p_legacy_hash !~ '^[a-f0-9]{64}$' then
    raise sqlstate 'PT403' using message = 'A valid legacy owner session is required.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_legacy_hash,0));
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
  select * into previous_claim from private.legacy_claim_history where legacy_owner_hash = p_legacy_hash for update;
  if previous_claim.owner_user_id is not null then
    if previous_claim.owner_user_id <> p_user_id then
      raise sqlstate 'PT403' using message = 'This browser session was already claimed by another account.';
    end if;
    return jsonb_build_object('claimed',true,'alreadyClaimed',true,
      'profileCount',previous_claim.profile_count,'assetCount',previous_claim.asset_count);
  end if;
  if exists (select 1 from public.profiles legacy join public.profiles account
    on account.payload_id = legacy.payload_id and account.owner_user_id = p_user_id
    where legacy.legacy_owner_hash = p_legacy_hash) then
    raise sqlstate 'PT409' using message = 'An account profile has the same identity. Resolve it before claiming.';
  end if;
  update public.profiles set owner_user_id = p_user_id,legacy_owner_hash = null,updated_at = now()
    where legacy_owner_hash = p_legacy_hash;
  get diagnostics profile_count = row_count;
  update public.profile_assets set owner_user_id = p_user_id,legacy_owner_hash = null
    where legacy_owner_hash = p_legacy_hash;
  get diagnostics asset_count = row_count;
  insert into private.legacy_claim_history(legacy_owner_hash,owner_user_id,profile_count,asset_count)
    values(p_legacy_hash,p_user_id,profile_count,asset_count);
  return jsonb_build_object('claimed',true,'alreadyClaimed',false,
    'profileCount',profile_count,'assetCount',asset_count);
end;
$$;
revoke all on function public.claim_legacy_profiles(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_legacy_profiles(uuid,text) to service_role;

create or replace function public.preview_legacy_claim(p_user_id uuid,p_legacy_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare claimed_by uuid; profiles jsonb; asset_count integer;
begin
  if p_user_id is null or not private.account_verified(p_user_id) then
    raise sqlstate 'PT401' using message = 'Verify your email and secure your account before claiming browser profiles.';
  end if;
  if p_legacy_hash is null or p_legacy_hash !~ '^[a-f0-9]{64}$' then
    raise sqlstate 'PT403' using message = 'A valid legacy owner session is required.';
  end if;
  select owner_user_id into claimed_by from private.legacy_claim_history where legacy_owner_hash = p_legacy_hash;
  if claimed_by is not null and claimed_by <> p_user_id then
    raise sqlstate 'PT403' using message = 'This browser session was already claimed by another account.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('handle',p.handle,
    'displayName',p.draft ->> 'displayName') order by p.updated_at desc), '[]'::jsonb)
    into profiles from public.profiles p where p.legacy_owner_hash = p_legacy_hash;
  select count(*)::integer into asset_count from public.profile_assets where legacy_owner_hash = p_legacy_hash;
  return jsonb_build_object('profiles',profiles,'assetCount',asset_count,'alreadyClaimed',claimed_by is not null);
end;
$$;
revoke all on function public.preview_legacy_claim(uuid,text) from public, anon, authenticated;
grant execute on function public.preview_legacy_claim(uuid,text) to service_role;

create or replace function private.enforce_waitlist_handle_hold() returns trigger
language plpgsql security definer set search_path = '' as $$
declare holder text;
begin
  if tg_op = 'UPDATE' and new.handle is not distinct from old.handle then return new; end if;
  select w.email into holder from private.waitlist w where w.handle_reservation = new.handle;
  if holder is null then return new; end if;
  if private.account_verified(new.owner_user_id) and exists (
    select 1 from auth.users u where u.id = new.owner_user_id and lower(btrim(u.email)) = holder
  ) then return new; end if;
  raise sqlstate 'PT409' using message = 'That handle is being held for someone else. Choose another.';
end;
$$;
revoke all on function private.enforce_waitlist_handle_hold() from public, anon, authenticated;
