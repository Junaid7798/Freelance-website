create function public.capture_profile_lead(p_handle text,p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare profile public.profiles%rowtype; email_address text := lower(btrim(p_email));
begin
  if email_address is null or length(email_address) > 254
    or email_address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise sqlstate 'PT400' using message = 'Enter a valid email address.';
  end if;
  select p.* into profile from public.profiles p
    join public.published_profiles pp on pp.profile_id = p.id
    where p.handle = private.normalized_handle(p_handle) for update of p;
  if profile.id is null then
    raise sqlstate 'PT404' using message = 'This preview is not collecting subscribers yet.';
  end if;
  if exists (select 1 from public.profile_leads l where l.profile_id = profile.id and l.email = email_address) then
    return;
  end if;
  if (select quota_enforcement from private.runtime_config where id)
    and private.profile_document(profile.id, '{}'::jsonb) ->> 'planStatus' = 'free'
    and (select count(*) from public.profile_leads l where l.profile_id = profile.id) >= 25 then
    raise sqlstate 'PT403' using message = 'This Free profile has reached its subscriber limit.';
  end if;
  insert into public.profile_leads(profile_id,email) values(profile.id,email_address)
    on conflict(profile_id,email) do nothing;
end;
$$;
revoke all on function public.capture_profile_lead(text,text) from public, anon, authenticated;
grant execute on function public.capture_profile_lead(text,text) to anon, authenticated, service_role;

create function private.read_subscribers(p_handle text,p_user_id uuid,p_owner_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare profile public.profiles%rowtype; result jsonb;
begin
  select * into profile from public.profiles where handle = private.normalized_handle(p_handle);
  if profile.id is null or not (coalesce(profile.owner_user_id = p_user_id, false)
    or coalesce(profile.legacy_owner_hash = p_owner_hash, false)) then
    raise sqlstate 'PT403' using message = 'Only the profile owner can export subscribers.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'username',profile.handle,
    'email',l.email,'capturedAt',l.captured_at) order by l.captured_at desc,l.id), '[]'::jsonb)
    into result from public.profile_leads l where l.profile_id = profile.id;
  return result;
end;
$$;
revoke all on function private.read_subscribers(text,uuid,text) from public, anon, authenticated;

create function public.account_read_subscribers(p_handle text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.read_subscribers(p_handle,private.confirmed_user(),null);
$$;
revoke all on function public.account_read_subscribers(text) from public, anon, authenticated;
grant execute on function public.account_read_subscribers(text) to authenticated;

create function public.legacy_read_subscribers(p_owner_hash text,p_handle text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_legacy_owner(p_owner_hash);
  return private.read_subscribers(p_handle,null,p_owner_hash);
end;
$$;
revoke all on function public.legacy_read_subscribers(text,text) from public, anon, authenticated;
grant execute on function public.legacy_read_subscribers(text,text) to service_role;
