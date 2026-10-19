create function public.preview_legacy_claim(p_user_id uuid,p_legacy_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare claimed_by uuid; profiles jsonb; asset_count integer;
begin
  if p_user_id is null or not exists (select 1 from auth.users u
    where u.id = p_user_id and u.email_confirmed_at is not null) then
    raise sqlstate 'PT401' using message = 'Confirm your email before claiming browser profiles.';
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

create function public.discard_failed_asset(p_id uuid,p_object_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare asset public.profile_assets%rowtype; removed_id uuid;
begin
  select * into asset from public.profile_assets where id = p_id and object_path = p_object_path;
  if asset.id is null then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(asset.owner_user_id::text,asset.legacy_owner_hash),0));
  delete from public.profile_assets a where a.id = p_id and a.object_path = p_object_path
    and a.owner_user_id is not distinct from asset.owner_user_id
    and a.legacy_owner_hash is not distinct from asset.legacy_owner_hash
    and a.profile_id is null
    and not exists (select 1 from public.published_profile_assets r where r.asset_id = a.id)
    and not exists (select 1 from public.profiles p
      where a.id in (select private.profile_asset_ids(p.draft)))
    returning a.id into removed_id;
  return removed_id is not null;
end;
$$;
revoke all on function public.discard_failed_asset(uuid,text) from public, anon, authenticated;
grant execute on function public.discard_failed_asset(uuid,text) to service_role;
