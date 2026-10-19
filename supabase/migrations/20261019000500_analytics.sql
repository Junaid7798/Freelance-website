alter table private.runtime_config add column analytics_enabled boolean not null default false;

create table private.traffic_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  delivery_key text not null check (delivery_key ~ '^[a-zA-Z0-9_-]{16,128}$'),
  kind text not null check (kind in ('page_view','link_click')),
  block_id text not null default '' check (length(block_id) <= 100),
  received_at timestamptz not null default now(),
  unique(profile_id, delivery_key),
  check ((kind = 'page_view' and block_id = '') or
    (kind = 'link_click' and block_id ~ '^[a-zA-Z0-9_.:-]{1,100}$'))
);
create index traffic_events_received on private.traffic_events(received_at);
create index traffic_events_profile_received on private.traffic_events(profile_id,received_at);

create table private.traffic_daily (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  block_id text not null default '' check (length(block_id) <= 100),
  views bigint not null default 0 check (views >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  primary key(profile_id,day,block_id)
);
create index traffic_daily_day on private.traffic_daily(day);
alter table private.traffic_events enable row level security;
alter table private.traffic_daily enable row level security;
revoke all on private.traffic_events, private.traffic_daily from public, anon, authenticated;
grant select, insert, update, delete on private.traffic_events, private.traffic_daily to service_role;

create function private.traffic_clickable(p_document jsonb,p_block_id text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare block jsonb;
begin
  select item into block from jsonb_array_elements(p_document -> 'blocks') item
    where item ->> 'id' = p_block_id;
  if block is null or block ->> 'isActive' is distinct from 'true'
    or block ->> 'type' not in ('link','bento_card','tour_date')
    or coalesce(block ->> 'destinationUrl','') !~* '^https?://[^[:space:]]+$' then return false; end if;
  if coalesce(block ->> 'scheduleStart','') <> '' and (block ->> 'scheduleStart')::timestamptz > now() then return false; end if;
  if coalesce(block ->> 'scheduleEnd','') <> '' and (block ->> 'scheduleEnd')::timestamptz <= now() then return false; end if;
  return true;
exception when others then return false;
end;
$$;
revoke all on function private.traffic_clickable(jsonb,text) from public, anon, authenticated;
