create function private.read_asset(p_id uuid,p_user_id uuid,p_owner_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.asset_document(a) from public.profile_assets a where a.id = p_id
    and (a.owner_user_id = p_user_id or a.legacy_owner_hash = p_owner_hash or exists (
      select 1 from public.published_profile_assets r where r.asset_id = a.id
    ));
$$;
revoke all on function private.read_asset(uuid,uuid,text) from public, anon, authenticated;

create function public.get_public_asset(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.read_asset(p_id,null,null);
$$;
revoke all on function public.get_public_asset(uuid) from public, anon, authenticated;
grant execute on function public.get_public_asset(uuid) to anon, authenticated, service_role;

create function public.account_get_asset(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.read_asset(p_id,private.confirmed_user(),null);
$$;
revoke all on function public.account_get_asset(uuid) from public, anon, authenticated;
grant execute on function public.account_get_asset(uuid) to authenticated;

create function public.legacy_get_asset(p_owner_hash text,p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_legacy_owner(p_owner_hash);
  return private.read_asset(p_id,null,p_owner_hash);
end;
$$;
revoke all on function public.legacy_get_asset(text,uuid) from public, anon, authenticated;
grant execute on function public.legacy_get_asset(text,uuid) to service_role;
