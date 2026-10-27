create or replace function private.clean_profile(p_profile jsonb) returns jsonb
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
  if p_profile ? 'pageLayout' then
    if jsonb_typeof(p_profile -> 'pageLayout') is distinct from 'object' then
      raise sqlstate 'PT400' using message = 'Invalid page layout.';
    end if;
    if jsonb_typeof(p_profile -> 'pageLayout' -> 'sections') is distinct from 'array' then
      raise sqlstate 'PT400' using message = 'Page layout needs sections.';
    end if;
    if jsonb_array_length(p_profile -> 'pageLayout' -> 'sections') not between 1 and 12 then
      raise sqlstate 'PT400' using message = 'Use between 1 and 12 sections.';
    end if;
  end if;
  if p_profile ? 'commerce' and jsonb_typeof(p_profile -> 'commerce') is distinct from 'object' then
    raise sqlstate 'PT400' using message = 'Invalid commerce settings.';
  end if;
  select jsonb_object_agg(key, value) into clean from jsonb_each(p_profile)
    where key = any(array['id','username','displayName','bio','avatarUrl','archetypeId',
      'trialEndsAt','timezone','socials','blocks','themeConfig','pixelConfig','seoConfig','importedFrom',
      'pageLayout','commerce']);
  return clean || jsonb_build_object('username', handle, 'planStatus', 'free', 'isVerified', false);
end;
$$;
revoke all on function private.clean_profile(jsonb) from public, anon, authenticated;
