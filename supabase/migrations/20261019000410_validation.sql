create function private.clean_profile(p_profile jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare clean jsonb; handle text;
begin
  if p_profile is null or jsonb_typeof(p_profile) <> 'object'
    or octet_length(p_profile::text) > 512000 then
    raise sqlstate 'PT400' using message = 'Invalid profile.';
  end if;
  handle := private.normalized_handle(p_profile ->> 'username');
  if jsonb_typeof(p_profile -> 'id') is distinct from 'string'
    or length(btrim(p_profile ->> 'id')) not between 1 and 100
    or jsonb_typeof(p_profile -> 'displayName') is distinct from 'string'
    or length(btrim(p_profile ->> 'displayName')) not between 1 and 100
    or jsonb_typeof(p_profile -> 'blocks') is distinct from 'array'
    or jsonb_typeof(p_profile -> 'socials') is distinct from 'array' then
    raise sqlstate 'PT400' using message = 'Add a valid profile identity, name, blocks and social links.';
  end if;
  if jsonb_array_length(p_profile -> 'blocks') > 60 or jsonb_array_length(p_profile -> 'socials') > 25 then
    raise sqlstate 'PT400' using message = 'This profile has too many blocks or social links.';
  end if;
  select jsonb_object_agg(key, value) into clean from jsonb_each(p_profile)
    where key = any(array['id','username','displayName','bio','avatarUrl','archetypeId',
      'trialEndsAt','timezone','socials','blocks','themeConfig','pixelConfig','seoConfig','importedFrom']);
  return clean || jsonb_build_object('username', handle, 'planStatus', 'free', 'isVerified', false);
end;
$$;
revoke all on function private.clean_profile(jsonb) from public, anon, authenticated;

create function private.block_count(p_profile jsonb, p_types text[]) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer from jsonb_array_elements(coalesce(p_profile -> 'blocks', '[]'::jsonb)) b
    where b ->> 'type' = any(p_types);
$$;
revoke all on function private.block_count(jsonb, text[]) from public, anon, authenticated;

create function private.paid_config_values(p_profile jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(name,value),'{}'::jsonb) from (
    select 'pixel:' || key as name,value from jsonb_each(coalesce(p_profile -> 'pixelConfig','{}'::jsonb))
      where nullif(btrim(value #>> '{}'),'') is not null
    union all
    select 'seo:' || key as name,value from jsonb_each(coalesce(p_profile -> 'seoConfig','{}'::jsonb))
      where key = any(array['metaTitle','metaDescription','ogImageUrl'])
      and nullif(btrim(value #>> '{}'),'') is not null
  ) fields;
$$;
revoke all on function private.paid_config_values(jsonb) from public, anon, authenticated;

create function private.profile_schedules(p_profile jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(b ->> 'id',jsonb_build_object(
    'start',coalesce(b ->> 'scheduleStart',''),'end',coalesce(b ->> 'scheduleEnd',''))),'{}'::jsonb)
  from jsonb_array_elements(coalesce(p_profile -> 'blocks','[]'::jsonb)) b
  where coalesce(b ->> 'scheduleStart','') <> '' or coalesce(b ->> 'scheduleEnd','') <> '';
$$;
revoke all on function private.profile_schedules(jsonb) from public, anon, authenticated;

create function private.check_paid_fields(p_profile jsonb,p_previous jsonb) returns void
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
end;
$$;
revoke all on function private.check_paid_fields(jsonb,jsonb) from public, anon, authenticated;

create function private.check_profile_quota(p_id uuid, p_profile jsonb, p_previous jsonb,
  p_publish boolean, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare link_count integer; previous_links integer; newsletter_count integer; previous_newsletters integer;
begin
  if not (select quota_enforcement from private.runtime_config where id)
    or private.profile_document(p_id, '{}'::jsonb) ->> 'planStatus' = 'pro' then return; end if;
  perform private.check_paid_fields(p_profile,p_previous);
  link_count := private.block_count(p_profile, array['link','bento_card']);
  previous_links := private.block_count(p_previous, array['link','bento_card']);
  newsletter_count := private.block_count(p_profile, array['lead_capture']);
  previous_newsletters := private.block_count(p_previous, array['lead_capture']);
  if link_count > greatest(15, previous_links) then
    raise sqlstate 'PT403' using message = 'Free profiles support up to 15 destination links. Upgrade this profile to add more.';
  end if;
  if newsletter_count > greatest(1, previous_newsletters) then
    raise sqlstate 'PT403' using message = 'Free profiles support one newsletter block. Upgrade this profile to add more.';
  end if;
  if p_user_id is not null and p_publish
    and not exists (select 1 from public.published_profiles where profile_id = p_id)
    and exists (select 1 from public.profiles p join public.published_profiles pp on pp.profile_id = p.id
      where p.owner_user_id = p_user_id and p.id <> p_id and not pp.legacy_grandfathered
      and private.profile_document(p.id, '{}'::jsonb) ->> 'planStatus' = 'free') then
    raise sqlstate 'PT403' using message = 'Your account already has a published Free profile. Upgrade this profile to publish it.';
  end if;
end;
$$;
revoke all on function private.check_profile_quota(uuid,jsonb,jsonb,boolean,uuid)
  from public, anon, authenticated;

create function private.profile_asset_ids(p_document jsonb) returns setof uuid
language sql immutable set search_path = '' as $$
  select distinct substring(value #>> '{}' from 13)::uuid
  from jsonb_path_query(p_document, '$.** ? (@.type() == "string")') value
  where value #>> '{}' ~ '^/api/assets/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$';
$$;
revoke all on function private.profile_asset_ids(jsonb) from public, anon, authenticated;

create function private.assert_profile_assets(p_profile jsonb, p_user_id uuid, p_owner_hash text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.profile_asset_ids(p_profile) ref(id)
    left join public.profile_assets a on a.id = ref.id
    where a.id is null or not (coalesce(a.owner_user_id = p_user_id, false)
      or coalesce(a.legacy_owner_hash = p_owner_hash, false))) then
    raise sqlstate 'PT403' using message = 'A profile image is unavailable or belongs to another creator.';
  end if;
end;
$$;
revoke all on function private.assert_profile_assets(jsonb,uuid,text) from public, anon, authenticated;
