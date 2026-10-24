-- After the 14-day trial a page keeps its existing links but cannot add beyond 5.
-- Before trials are switched on the legacy floor of 15 stays. Only the link floor and its message change.

create or replace function private.check_profile_quota(p_id uuid, p_profile jsonb, p_previous jsonb,
  p_publish boolean, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare link_count integer; previous_links integer; newsletter_count integer; previous_newsletters integer;
  link_floor integer := case when (select trials_enabled from private.runtime_config where id) then 5 else 15 end;
begin
  if not (select quota_enforcement from private.runtime_config where id)
    or private.profile_document(p_id, '{}'::jsonb) ->> 'planStatus' = 'pro' then return; end if;
  perform private.check_paid_fields(p_profile,p_previous);
  link_count := private.block_count(p_profile, array['link','bento_card']);
  previous_links := private.block_count(p_previous, array['link','bento_card']);
  newsletter_count := private.block_count(p_profile, array['lead_capture']);
  previous_newsletters := private.block_count(p_previous, array['lead_capture']);
  if link_count > greatest(link_floor, previous_links) then
    raise sqlstate 'PT403' using message = case when link_floor = 5
      then 'Free profiles support up to 5 destination links. Upgrade this profile to add more.'
      else 'Free profiles support up to 15 destination links. Upgrade this profile to add more.' end;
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
