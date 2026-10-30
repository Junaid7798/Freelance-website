create or replace function private.valid_canvas_placement(value jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare key text; number numeric;
begin
  if jsonb_typeof(value) is distinct from 'object'
    or not value ?& array['xPercent','yPx','widthPercent','minHeightPx','rotation','layer']
    or value - array['xPercent','yPx','widthPercent','minHeightPx','rotation','layer'] <> '{}'::jsonb then return false; end if;
  foreach key in array array['xPercent','yPx','widthPercent','minHeightPx','rotation','layer'] loop
    if jsonb_typeof(value -> key) is distinct from 'number' then return false; end if;
    number := (value ->> key)::numeric;
    if key = 'xPercent' and number not between 0 and 100
      or key = 'widthPercent' and number not between 0.1 and 100
      or key = 'yPx' and number not between 0 and 10000
      or key = 'minHeightPx' and number not between 1 and 10000
      or key = 'rotation' and number not between -360 and 360
      or key = 'layer' and (number not between 0 and 1000 or number <> trunc(number)) then return false; end if;
  end loop;
  return (value ->> 'xPercent')::numeric + (value ->> 'widthPercent')::numeric <= 100;
end;
$$;

create or replace function private.assert_builder_layout(profile jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare
  layout jsonb := profile -> 'pageLayout'; canvas jsonb; section jsonb; element jsonb; block jsonb;
  section_ids text[] := '{}'; canvas_sections text[] := '{}'; block_ids text[] := '{}'; profile_block_ids text[] := '{}';
  trim_characters text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  section_id text; block_id text; assigned text; key text; options jsonb;
begin
  if layout is null then return; end if;
  if not layout ? 'canvas' and (not layout ? 'version' or layout -> 'version' = '1'::jsonb) then return; end if;
  if layout -> 'version' is distinct from '2'::jsonb
    or jsonb_typeof(layout -> 'enabled') is distinct from 'boolean'
    or layout - array['version','enabled','sections','canvas'] <> '{}'::jsonb
    or jsonb_typeof(layout -> 'sections') is distinct from 'array' then
    raise sqlstate 'PT400' using message = 'Unsupported or invalid builder layout.';
  end if;
  if jsonb_array_length(layout -> 'sections') not between 1 and 12 then
    raise sqlstate 'PT400' using message = 'Use between 1 and 12 sections.';
  end if;
  options := '{"arrangement":["list","grid","carousel"],"columns":[1,2,3,4],"mobileColumns":[1,2],"aspect":["auto","square","portrait","landscape"],"gap":["tight","normal","roomy"],"align":["start","center"],"spaceAbove":["none","s","m","l"],"surface":["none","tint","card","inverse"],"width":["content","full-bleed"]}'::jsonb;
  for section in select value from jsonb_array_elements(layout -> 'sections') loop
    section_id := section ->> 'id';
    if jsonb_typeof(section) is distinct from 'object' or jsonb_typeof(section -> 'id') is distinct from 'string'
      or section_id !~ '^[a-z0-9-]{1,40}$' or section_id = any(section_ids)
      or section - array['id','name','arrangement','columns','mobileColumns','aspect','gap','align','spaceAbove','surface','width'] <> '{}'::jsonb then
      raise sqlstate 'PT400' using message = 'Invalid builder section.';
    end if;
    section_ids := array_append(section_ids, section_id);
    if section ? 'name' and (jsonb_typeof(section -> 'name') is distinct from 'string'
      or length(section ->> 'name') < 1
      or length(section ->> 'name') + length(regexp_replace(section ->> 'name',U&'[^\+010000-\+10FFFF]','','g')) > 40
      or btrim(section ->> 'name',trim_characters) <> section ->> 'name') then
      raise sqlstate 'PT400' using message = 'Invalid builder section name.';
    end if;
    for key in select jsonb_object_keys(options) loop
      if section ? key and not (options -> key @> jsonb_build_array(section -> key)) then
        raise sqlstate 'PT400' using message = 'Invalid builder section setting.';
      end if;
    end loop;
  end loop;
  for block in select value from jsonb_array_elements(profile -> 'blocks') loop
    block_id := block ->> 'id';
    if jsonb_typeof(block) is distinct from 'object' or jsonb_typeof(block -> 'id') is distinct from 'string'
      or length(block_id) < 1 or block_id <> btrim(block_id,trim_characters)
      or length(block_id) + length(regexp_replace(block_id,U&'[^\+010000-\+10FFFF]','','g')) > 100
      or block_id = any(profile_block_ids) then
      raise sqlstate 'PT400' using message = 'Content blocks must have unique canonical identifiers of at most 100 characters.';
    end if;
    profile_block_ids := array_append(profile_block_ids,block_id);
    if jsonb_typeof(block -> 'metadata') = 'object' and block -> 'metadata' ? 'section' then
      assigned := block -> 'metadata' ->> 'section';
      if jsonb_typeof(block -> 'metadata' -> 'section') is distinct from 'string'
        or assigned !~ '^[a-z0-9-]{1,40}$' or not assigned = any(section_ids) then
        raise sqlstate 'PT400' using message = 'Invalid builder section reference.';
      end if;
    end if;
  end loop;
  canvas := layout -> 'canvas';
  if jsonb_typeof(canvas) is distinct from 'object' or canvas -> 'version' is distinct from '1'::jsonb
    or canvas - array['version','sections'] <> '{}'::jsonb
    or jsonb_typeof(canvas -> 'sections') is distinct from 'array' then
    raise sqlstate 'PT400' using message = 'Invalid builder canvas.';
  end if;
  if jsonb_array_length(canvas -> 'sections') > 12 then raise sqlstate 'PT400' using message = 'Too many canvas sections.'; end if;
  for section in select value from jsonb_array_elements(canvas -> 'sections') loop
    section_id := section ->> 'sectionId';
    if jsonb_typeof(section) is distinct from 'object' or jsonb_typeof(section -> 'sectionId') is distinct from 'string'
      or not section_id = any(section_ids) or section_id = any(canvas_sections)
      or section - array['sectionId','elements'] <> '{}'::jsonb
      or jsonb_typeof(section -> 'elements') is distinct from 'array' then
      raise sqlstate 'PT400' using message = 'Invalid canvas section reference.';
    end if;
    canvas_sections := array_append(canvas_sections, section_id);
    for element in select value from jsonb_array_elements(section -> 'elements') loop
      block_id := element ->> 'blockId';
      if jsonb_typeof(element) is distinct from 'object' or jsonb_typeof(element -> 'blockId') is distinct from 'string'
        or block_id !~ '^[a-zA-Z0-9_-]{1,128}$' or block_id = any(block_ids) or cardinality(block_ids) >= 60
        or element - array['blockId','desktop','mobile'] <> '{}'::jsonb
        or not private.valid_canvas_placement(element -> 'desktop')
        or element ? 'mobile' and not private.valid_canvas_placement(element -> 'mobile') then
        raise sqlstate 'PT400' using message = 'Invalid canvas element.';
      end if;
      block_ids := array_append(block_ids, block_id);
      select value into block from jsonb_array_elements(profile -> 'blocks') where value ->> 'id' = block_id limit 1;
      assigned := block -> 'metadata' ->> 'section';
      if not coalesce(assigned = any(section_ids), false) then assigned := section_ids[1]; end if;
      if block is null or assigned <> section_id then raise sqlstate 'PT400' using message = 'Invalid canvas block reference.'; end if;
    end loop;
  end loop;
end;
$$;

revoke all on function private.valid_canvas_placement(jsonb) from public, anon, authenticated;
revoke all on function private.assert_builder_layout(jsonb) from public, anon, authenticated;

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
  perform private.assert_builder_layout(clean);
  return clean || jsonb_build_object('username', handle, 'planStatus', 'free', 'isVerified', false);
end;
$$;
revoke all on function private.clean_profile(jsonb) from public, anon, authenticated;
