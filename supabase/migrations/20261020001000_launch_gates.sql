update private.runtime_config set quota_enforcement = true where id;

create or replace function private.check_paid_fields(p_profile jsonb,p_previous jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare previous_schedules jsonb := private.profile_schedules(p_previous);
  next_schedules jsonb := private.profile_schedules(p_profile);
begin
  if private.paid_config_values(p_profile) is distinct from private.paid_config_values(p_previous) then
    raise sqlstate 'PT403' using message = 'Upgrade this profile to change tracking pixels or custom SEO.';
  end if;
  if exists (select 1 from jsonb_each(next_schedules) s
      where previous_schedules -> s.key is distinct from s.value)
    or exists (select 1 from jsonb_each(previous_schedules) s
      where exists (select 1 from jsonb_array_elements(p_profile -> 'blocks') b where b ->> 'id' = s.key)
      and next_schedules -> s.key is distinct from s.value) then
    raise sqlstate 'PT403' using message = 'Upgrade this profile to add or change scheduled visibility. Existing schedules remain protected.';
  end if;
  if coalesce(p_profile ->> 'importedFrom','') is distinct from coalesce(p_previous ->> 'importedFrom','') then
    raise sqlstate 'PT403' using message = 'Linktree import is included with Pro.';
  end if;
end;
$$;

create table private.mail_outbox (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  lead_id uuid not null unique references public.profile_leads(id) on delete cascade,
  recipient text not null,
  status text not null default 'pending' check (status in ('pending','sending','sent','skipped','exhausted')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  provider_id text,
  last_error text,
  created_at timestamptz not null default now()
);
alter table private.mail_outbox enable row level security;
revoke all on private.mail_outbox from public, anon, authenticated;
grant select, insert, update, delete on private.mail_outbox to service_role;

create or replace function public.capture_profile_lead(p_handle text,p_email text) returns void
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
    on conflict(profile_id,email) do nothing returning id into lead_id;
  if lead_id is null or private.profile_document(profile.id, '{}'::jsonb) ->> 'planStatus' <> 'pro' then return; end if;
  select u.email into recipient from auth.users u where u.id = profile.owner_user_id and u.email_confirmed_at is not null;
  if recipient is null then return; end if;
  insert into private.mail_outbox(profile_id, lead_id, recipient) values (profile.id, lead_id, recipient);
end;
$$;

create function public.claim_mail_notices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  with claimed as (
    update private.mail_outbox set status = 'sending'
    where id in (
      select id from private.mail_outbox where status = 'pending' and next_attempt_at <= now()
      order by created_at limit 10 for update skip locked)
    returning id, recipient, lead_id)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'recipient',recipient,'leadId',lead_id)),'[]'::jsonb)
    into result from claimed;
  return result;
end;
$$;
revoke all on function public.claim_mail_notices() from public, anon, authenticated;
grant execute on function public.claim_mail_notices() to service_role;

create function public.complete_mail_notice(p_id uuid, p_provider_id text, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare tries integer;
begin
  if p_error is null or btrim(p_error) = '' then
    update private.mail_outbox set status = 'sent', provider_id = left(coalesce(p_provider_id,'sent'), 200)
      where id = p_id and status = 'sending';
    return;
  end if;
  select attempts + 1 into tries from private.mail_outbox where id = p_id;
  update private.mail_outbox set attempts = coalesce(tries, 1),
    status = case when coalesce(tries, 1) >= 5 then 'exhausted' else 'pending' end,
    next_attempt_at = now() + make_interval(mins => coalesce(tries, 1)),
    last_error = left(p_error, 200)
    where id = p_id;
end;
$$;
revoke all on function public.complete_mail_notice(uuid,text,text) from public, anon, authenticated;
grant execute on function public.complete_mail_notice(uuid,text,text) to service_role;

create table private.custom_hostnames (
  hostname text primary key check (hostname ~ '^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}[a-z]{2,}$'),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  hostname_status text not null check (hostname_status in ('pending','active','error','suspended')),
  ssl_status text not null check (ssl_status in ('pending','active','error')),
  target text not null,
  updated_at timestamptz not null default now()
);
alter table private.custom_hostnames enable row level security;
revoke all on private.custom_hostnames from public, anon, authenticated;
grant select, insert, update, delete on private.custom_hostnames to service_role;

create function public.account_connect_hostname(p_handle text, p_host text) returns jsonb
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
  if private.profile_document(profile, '{}'::jsonb) ->> 'planStatus' <> 'pro' then
    raise sqlstate 'PT403' using message = 'A custom domain is included with Pro.';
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
revoke all on function public.account_connect_hostname(text,text) from public, anon, authenticated;
grant execute on function public.account_connect_hostname(text,text) to authenticated;

create function public.resolve_public_hostname(p_host text) returns text
language plpgsql security definer set search_path = '' as $$
declare host text := lower(btrim(p_host)); profile uuid; handle text; entitled text;
begin
  select h.profile_id, p.handle into profile, handle from private.custom_hostnames h
    join public.profiles p on p.id = h.profile_id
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

alter table private.traffic_events add column if not exists country text;
alter table private.traffic_events add column if not exists device text;
alter table private.traffic_events add column if not exists browser text;

drop function public.ingest_traffic_event(text,text,text,text);
create function public.ingest_traffic_event(p_handle text,p_kind text,p_block_id text,p_delivery_key text,
  p_country text default null, p_device text default null, p_browser text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare profile uuid; document jsonb; event_id uuid; block text := coalesce(p_block_id,'');
  today date := (now() at time zone 'UTC')::date;
  country text := case when p_country ~ '^[A-Z]{2}$' and p_country <> 'XX' then p_country else null end;
  device text := case when p_device in ('phone','tablet','desktop') then p_device else 'desktop' end;
  browser text := case when p_browser in ('instagram','tiktok','facebook','browser') then p_browser else 'browser' end;
begin
  if not (select analytics_enabled from private.runtime_config where id) then
    raise sqlstate 'PT503' using message = 'Traffic collection is not enabled.';
  end if;
  if p_kind is null or p_kind not in ('page_view','link_click') or p_delivery_key is null
    or p_delivery_key !~ '^[a-zA-Z0-9_-]{16,128}$' or p_handle is null
    or length(p_handle) > 60 or (p_kind = 'page_view' and block <> '')
    or (p_kind = 'link_click' and block !~ '^[a-zA-Z0-9_.:-]{1,100}$') then
    raise sqlstate 'PT400' using message = 'Invalid traffic delivery metadata.';
  end if;
  select profile_id,private.public_profile_document(profile_id,pp.document) into profile,document
    from public.published_profiles pp where handle = private.normalized_handle(p_handle) for share;
  if profile is null then raise sqlstate 'PT404' using message = 'Published profile not found.'; end if;
  if p_kind = 'link_click' and not private.traffic_clickable(document,block) then
    raise sqlstate 'PT400' using message = 'This link is not currently published and visible.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('traffic-ingest',0));
  if exists (select 1 from private.traffic_events where profile_id = profile and delivery_key = p_delivery_key) then
    return jsonb_build_object('accepted',true,'duplicate',true);
  end if;
  insert into private.traffic_events(profile_id,delivery_key,kind,block_id,country,device,browser)
    values(profile,p_delivery_key,p_kind,block,country,device,browser) returning id into event_id;
  insert into private.traffic_daily(profile_id,day,block_id,views,clicks)
    values(profile,today,'',(p_kind = 'page_view')::integer,(p_kind = 'link_click')::integer)
    on conflict(profile_id,day,block_id) do update set
      views = traffic_daily.views + excluded.views, clicks = traffic_daily.clicks + excluded.clicks;
  if p_kind = 'link_click' then
    insert into private.traffic_daily(profile_id,day,block_id,clicks) values(profile,today,block,1)
      on conflict(profile_id,day,block_id) do update set clicks = traffic_daily.clicks + 1;
  end if;
  delete from private.traffic_events where received_at < now() - interval '30 days';
  delete from private.traffic_daily where day < (now() at time zone 'UTC')::date - 89;
  return jsonb_build_object('accepted',true,'duplicate',false);
end;
$$;
revoke all on function public.ingest_traffic_event(text,text,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.ingest_traffic_event(text,text,text,text,text,text,text) to anon, authenticated, service_role;

create or replace function public.account_read_traffic(p_handle text,p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := private.confirmed_user(); profile uuid; document jsonb; daily jsonb; links jsonb;
  browsers jsonb; devices jsonb; countries jsonb; start_day date; start_at timestamptz;
begin
  if p_days is null or p_days not in (1,7,30) then raise sqlstate 'PT400' using message = 'Choose a 1, 7, or 30 day range.'; end if;
  select p.id,p.draft into profile,document from public.profiles p
    where p.handle = private.normalized_handle(p_handle) and p.owner_user_id = actor;
  if profile is null then raise sqlstate 'PT403' using message = 'Traffic is available only to the profile owner.'; end if;
  if private.profile_document(profile,document) ->> 'planStatus' <> 'pro' then
    raise sqlstate 'PT403' using message = 'Traffic analytics are included with Pro.';
  end if;
  start_day := (now() at time zone 'UTC')::date - (p_days - 1);
  start_at := start_day::timestamp at time zone 'UTC';
  select coalesce(jsonb_agg(jsonb_build_object('day',day,'views',views,'clicks',clicks) order by day),'[]'::jsonb)
    into daily from private.traffic_daily where profile_id = profile and day >= start_day and block_id = '';
  select coalesce(jsonb_agg(jsonb_build_object('blockId',block_id,'clicks',clicks)),'[]'::jsonb) into links
    from (select block_id,sum(clicks) clicks from private.traffic_daily
      where profile_id = profile and day >= start_day and block_id <> '' group by block_id
      order by sum(clicks) desc,block_id limit 100) ranked;
  select coalesce(jsonb_agg(jsonb_build_object('label',label,'count',total)),'[]'::jsonb) into browsers
    from (select browser label, count(*) total from private.traffic_events
      where profile_id = profile and received_at >= start_at and browser is not null group by browser order by count(*) desc limit 12) rows;
  select coalesce(jsonb_agg(jsonb_build_object('label',label,'count',total)),'[]'::jsonb) into devices
    from (select device label, count(*) total from private.traffic_events
      where profile_id = profile and received_at >= start_at and device is not null group by device order by count(*) desc limit 12) rows;
  select coalesce(jsonb_agg(jsonb_build_object('label',label,'count',total)),'[]'::jsonb) into countries
    from (select country label, count(*) total from private.traffic_events
      where profile_id = profile and received_at >= start_at and country is not null group by country order by count(*) desc limit 12) rows;
  return jsonb_build_object('handle',p_handle,'days',p_days,'asOf',now(),'daily',daily,'links',links,
    'browsers',browsers,'devices',devices,'countries',countries);
end;
$$;
