create or replace function public.resolve_public_hostname(p_host text) returns text
language plpgsql security definer set search_path = '' as $$
declare host text := lower(btrim(p_host)); profile uuid; handle text; entitled text;
begin
  select h.profile_id, p.handle into profile, handle from private.custom_hostnames h
    join public.profiles p on p.id = h.profile_id
    join public.published_profiles pp on pp.profile_id = p.id
    where h.hostname = host and h.hostname_status = 'active' and h.ssl_status = 'active';
  if profile is null then return null; end if;
  entitled := private.profile_document(profile, '{}'::jsonb) ->> 'planStatus';
  if entitled <> 'pro' then
    update private.custom_hostnames set hostname_status = 'suspended', updated_at = now() where hostname = host;
    return null;
  end if;
  return handle;
end;
$$;
revoke all on function public.resolve_public_hostname(text) from public, anon, authenticated;
grant execute on function public.resolve_public_hostname(text) to anon, authenticated, service_role;
