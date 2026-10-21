create or replace function private.profile_document(p_profile_id uuid, p_document jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p_document || jsonb_build_object(
    'planStatus', case when exists (
      select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
        and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
    ) then 'pro' else 'free' end,
    'planGrant', case
      when exists (
        select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
          and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
          and e.source = 'dodo') then 'paid'
      when exists (
        select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
          and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
      ) then 'gift' else 'free' end,
    'isVerified', false);
$$;
revoke all on function private.profile_document(uuid, jsonb) from public, anon, authenticated;

create or replace function public.capture_profile_lead(p_handle text, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare profile public.profiles%rowtype; email_address text := lower(btrim(p_email));
  lead_id uuid; recipient text;
begin
  if email_address is null or length(email_address) > 254
    or email_address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise sqlstate 'PT400' using message = 'Enter a valid email address.';
  end if;
  select p.* into profile from public.profiles p
    join public.published_profiles pp on pp.profile_id = p.id
    where p.handle = private.normalized_handle(p_handle) for update of p;
  if profile.id is null then raise sqlstate 'PT404' using message = 'This preview is not collecting subscribers yet.'; end if;
  if exists (select 1 from public.profile_leads l where l.profile_id = profile.id and l.email = email_address) then return; end if;
  if (select quota_enforcement from private.runtime_config where id)
    and private.profile_document(profile.id, '{}'::jsonb) ->> 'planStatus' = 'free'
    and (select count(*) from public.profile_leads l where l.profile_id = profile.id) >= 25 then
    raise sqlstate 'PT403' using message = 'This Free profile has reached its subscriber limit.';
  end if;
  insert into public.profile_leads(profile_id, email) values (profile.id, email_address)
    on conflict(profile_id, email) do nothing returning id into lead_id;
  if lead_id is null or private.profile_document(profile.id, '{}'::jsonb) ->> 'planGrant' is distinct from 'paid' then return; end if;
  select u.email into recipient from auth.users u where u.id = profile.owner_user_id and u.email_confirmed_at is not null;
  if recipient is null then return; end if;
  insert into private.mail_outbox(profile_id, lead_id, recipient) values (profile.id, lead_id, recipient);
end;
$$;
revoke all on function public.capture_profile_lead(text, text) from public, anon, authenticated;
grant execute on function public.capture_profile_lead(text, text) to anon, authenticated, service_role;

create or replace function public.account_connect_hostname(p_handle text, p_host text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actor uuid := private.confirmed_user(); profile uuid; host text := lower(btrim(p_host));
begin
  if host is null or host !~ '^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}[a-z]{2,}$' then
    raise sqlstate 'PT400' using message = 'Enter a subdomain such as links.example.com.';
  end if;
  select p.id into profile from public.profiles p
    join public.published_profiles pp on pp.profile_id = p.id
    where p.handle = private.normalized_handle(p_handle) and p.owner_user_id = actor;
  if profile is null then raise sqlstate 'PT403' using message = 'Publish this page before connecting a domain.'; end if;
  if private.profile_document(profile, '{}'::jsonb) ->> 'planGrant' is distinct from 'paid' then
    raise sqlstate 'PT403' using message = 'A custom domain needs a paid subscription.';
  end if;
  if exists (select 1 from private.custom_hostnames where hostname = host and profile_id <> profile) then
    raise sqlstate 'PT409' using message = 'That hostname is already connected to another page.';
  end if;
  if exists (select 1 from private.custom_hostnames where profile_id = profile and hostname <> host) then
    raise sqlstate 'PT409' using message = 'This page already has a hostname. Remove it before adding another.';
  end if;
  insert into private.custom_hostnames(hostname, profile_id, hostname_status, ssl_status, target)
    values (host, profile, 'pending', 'pending', 'customers.flought.com')
    on conflict(hostname) do update set hostname_status = 'pending', ssl_status = 'pending', updated_at = now();
  return jsonb_build_object('hostname', host, 'status', 'pending', 'target', 'customers.flought.com');
end;
$$;
revoke all on function public.account_connect_hostname(text, text) from public, anon, authenticated;
grant execute on function public.account_connect_hostname(text, text) to authenticated;

create or replace function public.resolve_public_hostname(p_host text) returns text
language plpgsql security definer set search_path = '' as $$
declare host text := lower(btrim(p_host)); profile uuid; handle text; entitled text;
begin
  select h.profile_id, p.handle into profile, handle from private.custom_hostnames h
    join public.profiles p on p.id = h.profile_id
    join public.published_profiles pp on pp.profile_id = p.id
    where h.hostname = host and h.hostname_status = 'active' and h.ssl_status = 'active';
  if profile is null then return null; end if;
  entitled := private.profile_document(profile, '{}'::jsonb) ->> 'planGrant';
  if entitled is distinct from 'paid' then
    update private.custom_hostnames set hostname_status = 'suspended', updated_at = now() where hostname = host;
    return null;
  end if;
  return handle;
end;
$$;
revoke all on function public.resolve_public_hostname(text) from public, anon, authenticated;
grant execute on function public.resolve_public_hostname(text) to anon, authenticated, service_role;
