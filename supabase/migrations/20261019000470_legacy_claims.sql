create function public.claim_legacy_profiles(p_user_id uuid,p_legacy_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare previous_claim private.legacy_claim_history%rowtype; profile_count integer; asset_count integer;
begin
  if p_user_id is null or not exists (select 1 from auth.users u
    where u.id = p_user_id and u.email_confirmed_at is not null) then
    raise sqlstate 'PT401' using message = 'Confirm your email before claiming browser profiles.';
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
