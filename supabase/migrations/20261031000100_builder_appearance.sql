-- Builder appearance: an optional `appearance` object inside a version 2 page layout.
-- Additive and local-only until the readers -> SQL -> minimum writer 2 -> writer-enable rollout. Version 1 layouts are unchanged.
-- Every enum below must match src/lib/creatorAppearanceTypes.ts; tests/builder-appearance-parity.test.cjs compares them.

create or replace function private.appearance_options() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"limits":{"blocks":60,"sections":12,"presets":8,"presetNameLength":40},"colorPattern":"^(ink|muted|accent|surface|line|page|#[0-9a-f]{6})$","block":{"colors":["fill","ink","border"],"flags":[],"enums":{"surface":["none","tint","card","inverse","outline"],"borderWeight":["none","hairline","strong"],"radius":["none","s","m","l","pill"],"padding":["none","s","m","l"],"shadow":["none","soft","hard"],"titleFont":["body","display"],"titleScale":["s","m","l","xl"],"titleWeight":["regular","medium","bold"],"titleCase":["none","upper"],"align":["start","center"],"imageFit":["cover","contain"]}},"section":{"colors":["fill","ink"],"flags":["accentRule"],"enums":{"padding":["none","s","m","l"],"divider":["none","top","bottom","both"],"headingScale":["s","m","l","xl"]}},"header":{"colors":[],"flags":[],"enums":{"nameScale":["m","l","xl","display"],"nameFont":["body","display"],"rule":["none","below","accent-top"]}}}'::jsonb;
$$;

create or replace function private.valid_color_ref(value jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(value) = 'string' and (value #>> '{}') ~ '^(ink|muted|accent|surface|line|page|#[0-9a-f]{6})$';
$$;

create or replace function private.valid_appearance_style(style jsonb, kind text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare config jsonb := private.appearance_options() -> kind; key text; entry jsonb;
begin
  if config is null or jsonb_typeof(style) is distinct from 'object' then return false; end if;
  for key, entry in select * from jsonb_each(style) loop
    if config -> 'enums' ? key then
      if jsonb_typeof(entry) is distinct from 'string' or not (config -> 'enums' -> key) ? (entry #>> '{}') then return false; end if;
    elsif config -> 'colors' ? key then
      if not private.valid_color_ref(entry) then return false; end if;
    elsif config -> 'flags' ? key then
      if jsonb_typeof(entry) is distinct from 'boolean' then return false; end if;
    else
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create or replace function private.valid_block_style(style jsonb) returns boolean
language sql immutable set search_path = '' as $$ select private.valid_appearance_style(style, 'block'); $$;
create or replace function private.valid_section_style(style jsonb) returns boolean
language sql immutable set search_path = '' as $$ select private.valid_appearance_style(style, 'section'); $$;
create or replace function private.valid_header_style(style jsonb) returns boolean
language sql immutable set search_path = '' as $$ select private.valid_appearance_style(style, 'header'); $$;

create or replace function private.assert_builder_appearance(appearance jsonb, section_ids text[], block_ids text[]) returns void
language plpgsql immutable set search_path = '' as $$
declare
  limits jsonb := private.appearance_options() -> 'limits'; entry jsonb; seen text[]; id text; name text;
  trim_characters text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
begin
  if jsonb_typeof(appearance) is distinct from 'object' or appearance -> 'version' is distinct from '1'::jsonb
    or appearance - array['version','blocks','sections','header','presets'] <> '{}'::jsonb
    or jsonb_typeof(appearance -> 'blocks') is distinct from 'array'
    or jsonb_typeof(appearance -> 'sections') is distinct from 'array'
    or jsonb_typeof(appearance -> 'presets') is distinct from 'array'
    or appearance ? 'header' and not private.valid_header_style(appearance -> 'header') then
    raise sqlstate 'PT400' using message = 'Invalid builder appearance.';
  end if;
  if jsonb_array_length(appearance -> 'blocks') > (limits ->> 'blocks')::integer
    or jsonb_array_length(appearance -> 'sections') > (limits ->> 'sections')::integer
    or jsonb_array_length(appearance -> 'presets') > (limits ->> 'presets')::integer then
    raise sqlstate 'PT400' using message = 'Too many styled items or presets.';
  end if;
  seen := '{}';
  for entry in select value from jsonb_array_elements(appearance -> 'blocks') loop
    id := entry ->> 'blockId';
    if jsonb_typeof(entry) is distinct from 'object' or not entry ?& array['blockId','style']
      or entry - array['blockId','style'] <> '{}'::jsonb or jsonb_typeof(entry -> 'blockId') is distinct from 'string'
      or not id = any(block_ids) or id = any(seen) or not private.valid_block_style(entry -> 'style') then
      raise sqlstate 'PT400' using message = 'Invalid block appearance.';
    end if;
    seen := array_append(seen, id);
  end loop;
  seen := '{}';
  for entry in select value from jsonb_array_elements(appearance -> 'sections') loop
    id := entry ->> 'sectionId';
    if jsonb_typeof(entry) is distinct from 'object' or not entry ?& array['sectionId','style']
      or entry - array['sectionId','style'] <> '{}'::jsonb or jsonb_typeof(entry -> 'sectionId') is distinct from 'string'
      or not id = any(section_ids) or id = any(seen) or not private.valid_section_style(entry -> 'style') then
      raise sqlstate 'PT400' using message = 'Invalid section appearance.';
    end if;
    seen := array_append(seen, id);
  end loop;
  seen := '{}';
  for entry in select value from jsonb_array_elements(appearance -> 'presets') loop
    id := entry ->> 'id';
    name := entry ->> 'name';
    if jsonb_typeof(entry) is distinct from 'object' or not entry ?& array['id','name','style']
      or entry - array['id','name','style'] <> '{}'::jsonb
      or jsonb_typeof(entry -> 'id') is distinct from 'string' or id !~ '^[a-z0-9-]{1,40}$' or id = any(seen)
      or jsonb_typeof(entry -> 'name') is distinct from 'string' or length(name) < 1
      or length(name) + length(regexp_replace(name,U&'[^\+010000-\+10FFFF]','','g')) > (limits ->> 'presetNameLength')::integer
      or btrim(name,trim_characters) <> name
      or not private.valid_block_style(entry -> 'style') then
      raise sqlstate 'PT400' using message = 'Invalid appearance preset.';
    end if;
    seen := array_append(seen, id);
  end loop;
end;
$$;

-- Replaces the 20261029000100 version. The only changes are the accepted 'appearance' key and the final appearance assertion.
create or replace function private.assert_builder_layout(profile jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare
  layout jsonb := profile -> 'pageLayout'; canvas jsonb; section jsonb; element jsonb; block jsonb;
  section_ids text[] := '{}'; canvas_sections text[] := '{}'; block_ids text[] := '{}'; profile_block_ids text[] := '{}';
  trim_characters text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  section_id text; block_id text; assigned text; key text; options jsonb;
begin
  if layout is null then return; end if;
  if not layout ? 'canvas' and not layout ? 'appearance' and (not layout ? 'version' or layout -> 'version' = '1'::jsonb) then return; end if;
  if layout -> 'version' is distinct from '2'::jsonb
    or jsonb_typeof(layout -> 'enabled') is distinct from 'boolean'
    or layout - array['version','enabled','sections','canvas','appearance'] <> '{}'::jsonb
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
  if layout ? 'appearance' then
    perform private.assert_builder_appearance(layout -> 'appearance', section_ids, profile_block_ids);
  end if;
end;
$$;

revoke all on function private.appearance_options() from public, anon, authenticated, service_role;
revoke all on function private.valid_color_ref(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.valid_appearance_style(jsonb, text) from public, anon, authenticated, service_role;
revoke all on function private.valid_block_style(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.valid_section_style(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.valid_header_style(jsonb) from public, anon, authenticated, service_role;
revoke all on function private.assert_builder_appearance(jsonb, text[], text[]) from public, anon, authenticated, service_role;
revoke all on function private.assert_builder_layout(jsonb) from public, anon, authenticated, service_role;
