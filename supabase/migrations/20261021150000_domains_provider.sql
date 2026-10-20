alter table private.custom_hostnames
  add column if not exists provider_id text,
  add column if not exists verification jsonb not null default '{}'::jsonb;

create function public.service_upsert_custom_hostname(p_row jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare host text := p_row ->> 'hostname'; incoming uuid := (p_row ->> 'profile_id')::uuid; existing uuid;
begin
  select profile_id into existing from private.custom_hostnames where hostname = host;
  if existing is not null and existing <> incoming then
    raise exception 'That hostname is already connected to another page.' using errcode = 'P0001';
  end if;
  insert into private.custom_hostnames(hostname, profile_id, hostname_status, ssl_status, target, updated_at)
    values (
      host,
      incoming,
      coalesce(p_row ->> 'hostname_status', 'pending'),
      coalesce(p_row ->> 'ssl_status', 'pending'),
      coalesce(p_row ->> 'target', 'customers.flought.com'),
      coalesce((p_row ->> 'updated_at')::timestamptz, now())
    )
    on conflict (hostname) do update set
      hostname_status = excluded.hostname_status,
      ssl_status = excluded.ssl_status,
      target = excluded.target,
      updated_at = excluded.updated_at;
end;
$$;
revoke all on function public.service_upsert_custom_hostname(jsonb) from public, anon, authenticated;
grant execute on function public.service_upsert_custom_hostname(jsonb) to service_role;

create function public.service_count_custom_hostnames() returns integer
language sql security definer set search_path = '' as $$
  select count(*)::integer from private.custom_hostnames;
$$;
revoke all on function public.service_count_custom_hostnames() from public, anon, authenticated;
grant execute on function public.service_count_custom_hostnames() to service_role;

create function public.service_hostname_exists(p_hostname text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (select 1 from private.custom_hostnames where hostname = lower(btrim(p_hostname)));
$$;
revoke all on function public.service_hostname_exists(text) from public, anon, authenticated;
grant execute on function public.service_hostname_exists(text) to service_role;

create function public.service_sync_custom_hostname(
  p_hostname text, p_provider_id text, p_hostname_status text, p_ssl_status text, p_verification jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.custom_hostnames set
    provider_id = coalesce(p_provider_id, provider_id),
    hostname_status = p_hostname_status,
    ssl_status = p_ssl_status,
    verification = coalesce(p_verification, verification),
    updated_at = now()
  where hostname = lower(btrim(p_hostname));
end;
$$;
revoke all on function public.service_sync_custom_hostname(text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.service_sync_custom_hostname(text,text,text,text,jsonb) to service_role;

create function public.account_get_hostname(p_handle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actor uuid := private.confirmed_user(); row private.custom_hostnames%rowtype;
begin
  select h.* into row from private.custom_hostnames h
    join public.profiles p on p.id = h.profile_id
    where p.handle = private.normalized_handle(p_handle) and p.owner_user_id = actor;
  if row.hostname is null then return null; end if;
  return jsonb_build_object(
    'hostname', row.hostname, 'status', row.hostname_status, 'sslStatus', row.ssl_status,
    'target', row.target, 'verification', row.verification, 'providerId', row.provider_id
  );
end;
$$;
revoke all on function public.account_get_hostname(text) from public, anon, authenticated;
grant execute on function public.account_get_hostname(text) to authenticated;
