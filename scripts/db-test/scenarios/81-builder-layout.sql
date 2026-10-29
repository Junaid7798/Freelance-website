begin;
do $$
declare
  profile jsonb := '{"id":"builder-test","username":"builder-test","displayName":"Creator","blocks":[{"id":"one","metadata":{"section":"first"}}],"socials":[]}'::jsonb;
  layout jsonb := '{"version":2,"enabled":true,"sections":[{"id":"first","arrangement":"grid"}],"canvas":{"version":1,"sections":[{"sectionId":"first","elements":[{"blockId":"one","desktop":{"xPercent":0,"yPx":0,"widthPercent":100,"minHeightPx":80,"rotation":0,"layer":1}}]}]}}'::jsonb;
  bad jsonb; result jsonb; item jsonb; revision_before integer;
begin
  result := private.clean_profile(profile || jsonb_build_object('pageLayout', layout));
  assert result -> 'pageLayout' = layout, 'v2 geometry must survive exactly';
  item := jsonb_set(profile,'{blocks,0,metadata}','{}');
  assert private.clean_profile(item || jsonb_build_object('pageLayout',layout)) -> 'pageLayout' = layout, 'omitted block section falls back to first';
  item := jsonb_set(profile,'{blocks,0,id}',to_jsonb(repeat(U&'\+01F600',50)))
    || jsonb_build_object('pageLayout',layout || '{"canvas":{"version":1,"sections":[]}}'::jsonb);
  assert private.clean_profile(item) -> 'blocks' = item -> 'blocks', '100 UTF-16 code-unit IDs remain valid without placements';
  item := jsonb_set(layout,'{sections,0,name}',to_jsonb(repeat(U&'\+01F600',20)));
  assert private.clean_profile(profile || jsonb_build_object('pageLayout',item)) -> 'pageLayout' = item, '40 UTF-16 unit names remain valid';
  item := jsonb_set(layout,'{sections,0,name}',to_jsonb(U&'\200BName\200B'::text));
  assert private.clean_profile(profile || jsonb_build_object('pageLayout',item)) -> 'pageLayout' = item, 'zero-width spaces are not ECMAScript trim characters';
  assert not private.clean_profile(profile) ? 'pageLayout', 'legacy profiles gain no layout';
  item := '{"version":1,"enabled":true,"sections":[{"id":"legacy","arrangement":"unknown"}]}'::jsonb;
  assert private.clean_profile(profile || jsonb_build_object('pageLayout',item)) -> 'pageLayout' = item, 'v1 SQL behavior remains unchanged';
  item := item - 'version';
  assert private.clean_profile(profile || jsonb_build_object('pageLayout',item)) -> 'pageLayout' = item, 'unversioned legacy SQL behavior remains unchanged';
  item := jsonb_set(layout,'{enabled}','false');
  assert private.clean_profile(profile || jsonb_build_object('pageLayout',item)) -> 'pageLayout' = item, 'disabled canvas must be preserved';
  foreach bad in array array[
    jsonb_set(layout,'{version}','3'), jsonb_set(layout,'{version}','"2"'),
    layout - 'canvas', layout || '{"unknown":true}'::jsonb,
    jsonb_set(layout,'{version}','1'), layout - 'version',
    jsonb_set(layout,'{canvas,sections,0,elements,0,desktop,widthPercent}','101'),
    jsonb_set(layout,'{canvas,sections,0,elements,0,desktop,layer}','0.5'),
    jsonb_set(layout,'{canvas,sections,0,elements,0,mobile}','null'),
    jsonb_set(layout,'{canvas,sections,0,elements,0,desktop}','{}'),
    jsonb_set(layout,'{canvas,sections,0,elements,0,blockId}','"missing"'),
    jsonb_set(layout,'{canvas,sections,0,sectionId}','"missing"'),
    jsonb_set(layout,'{sections,0,arrangement}','"unknown"'),
    jsonb_set(layout,'{sections,0,columns}','"2"'),
    jsonb_set(layout,'{sections,0,name}',to_jsonb(repeat(U&'\+01F600',21))),
    jsonb_set(layout,'{sections,0,name}',to_jsonb(U&'\00A0Name'::text)),
    jsonb_set(layout,'{sections,0,name}',to_jsonb(U&'Name\FEFF'::text)),
    jsonb_set(layout,'{sections,0,name}',to_jsonb(U&'\2028Name\2029'::text)),
    jsonb_set(layout,'{canvas,sections,0,elements}', (layout #> '{canvas,sections,0,elements}') || (layout #> '{canvas,sections,0,elements}'))
  ] loop
    begin
      perform private.clean_profile(profile || jsonb_build_object('pageLayout',bad));
      raise exception 'Malformed v2 accepted: %', bad;
    exception when sqlstate 'PT400' then null;
    end;
  end loop;
  assert not has_function_privilege('authenticated','private.assert_builder_layout(jsonb)','EXECUTE'), 'validator is private';
  assert not has_function_privilege('anon','private.clean_profile(jsonb)','EXECUTE'), 'cleaner stays private';
  insert into public.profiles(payload_id,handle,legacy_owner_hash,draft,revision)
    values ('builder-test','builder-test',repeat('a',64),profile,1);
  perform private.save_profile(profile || jsonb_build_object('pageLayout',layout),false,1,null,repeat('a',64));
  assert (select draft -> 'pageLayout' = layout from public.profiles where handle = 'builder-test'), 'draft round trip preserves canvas';
  perform private.save_profile(profile || jsonb_build_object('pageLayout',layout),true,2,null,repeat('a',64));
  assert (select document -> 'pageLayout' = layout from public.published_profiles where handle = 'builder-test'), 'publication round trip preserves canvas';
  select revision into revision_before from public.profiles where handle = 'builder-test';
  begin
    perform private.save_profile(profile || jsonb_build_object('pageLayout',jsonb_set(layout,'{version}','3')),true,revision_before,null,repeat('a',64));
    raise exception 'Future version save accepted';
  exception when sqlstate 'PT400' then null;
  end;
  assert (select revision = revision_before and draft -> 'pageLayout' = layout from public.profiles where handle = 'builder-test'), 'rejected save preserves draft and revision';
  assert (select document -> 'pageLayout' = layout from public.published_profiles where handle = 'builder-test'), 'rejected save preserves publication';
  for bad in select value from jsonb_array_elements('[null,12,"missing","FIRST"," first ",{},[]]'::jsonb) loop
    item := jsonb_set(profile,'{blocks,0,metadata,section}',bad) || jsonb_build_object('pageLayout',layout);
    begin
      perform private.save_profile(item,true,revision_before,null,repeat('a',64));
      raise exception 'Invalid section reference accepted: %',bad;
    exception when sqlstate 'PT400' then null;
    end;
    assert (select revision = revision_before and draft -> 'pageLayout' = layout from public.profiles where handle = 'builder-test'), 'invalid section save preserves draft and revision';
    assert (select document -> 'pageLayout' = layout from public.published_profiles where handle = 'builder-test'), 'invalid section save preserves publication';
  end loop;
  foreach bad in array array[
    jsonb_build_array((profile -> 'blocks' -> 0) - 'id'),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}','null')),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}','12')),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}','""')),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}','" one "')),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}',to_jsonb(U&'\00A0one\FEFF'::text))),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}',to_jsonb(repeat('x',101)))),
    jsonb_build_array(jsonb_set(profile -> 'blocks' -> 0,'{id}',to_jsonb(repeat(U&'\+01F600',51)))),
    (profile -> 'blocks') || (profile -> 'blocks')
  ] loop
    item := profile || jsonb_build_object('blocks',bad,'pageLayout',layout || '{"canvas":{"version":1,"sections":[]}}'::jsonb);
    begin
      perform private.save_profile(item,true,revision_before,null,repeat('a',64));
      raise exception 'Invalid block identifiers accepted: %',bad;
    exception when sqlstate 'PT400' then null;
    end;
    assert (select revision = revision_before and draft -> 'pageLayout' = layout from public.profiles where handle = 'builder-test'), 'invalid IDs preserve draft and revision';
    assert (select document -> 'pageLayout' = layout from public.published_profiles where handle = 'builder-test'), 'invalid IDs preserve publication';
  end loop;
end;
$$;
rollback;
