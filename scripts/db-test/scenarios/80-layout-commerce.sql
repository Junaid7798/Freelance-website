begin;

do $$
declare
  legacy jsonb := '{"id":"layout-commerce-check","username":"layout-commerce-check","displayName":"Creator","blocks":[],"socials":[]}'::jsonb;
  layout jsonb := '{"version":1,"enabled":true,"sections":[{"id":"first","arrangement":"grid"}]}'::jsonb;
  commerce jsonb := '{"disclosureText":"Some links are sponsored."}'::jsonb;
  product jsonb := '{"id":"product","type":"link","metadata":{"product":{"v":1,"relationship":"sponsored","images":[{"url":"/api/assets/11111111-1111-4111-8111-111111111111","alt":"Creator-owned product"}]}}}'::jsonb;
  result jsonb;
  bad jsonb;
begin
  result := private.clean_profile(legacy);
  assert not result ? 'pageLayout' and not result ? 'commerce', 'Legacy profiles gain no new fields';
  assert result ->> 'planStatus' = 'free' and (result ->> 'isVerified')::boolean = false;
  result := private.clean_profile(legacy || jsonb_build_object('pageLayout', layout, 'commerce', commerce,
    'blocks', jsonb_build_array(product), 'unknown', true, 'planStatus', 'pro', 'isVerified', true));
  assert result -> 'pageLayout' = layout and result -> 'commerce' = commerce, 'Optional top-level keys survive';
  assert result -> 'blocks' -> 0 = product, 'Product metadata survives without a new block type';
  assert not result ? 'unknown', 'The existing whitelist still applies';
  assert result ->> 'planStatus' = 'free' and (result ->> 'isVerified')::boolean = false, 'No privilege escalation';
  assert exists (select 1 from private.profile_asset_ids(result) asset(id)
    where asset.id = '11111111-1111-4111-8111-111111111111'::uuid), 'Nested product assets remain subject to ownership checks';
  for bad in select value from jsonb_array_elements('[null,[],"bad",{}, {"sections":null},{"sections":{}},{"sections":[]}]'::jsonb)
  loop
    begin
      perform private.clean_profile(legacy || jsonb_build_object('pageLayout', bad));
      raise exception 'Malformed layout was accepted: %', bad;
    exception when sqlstate 'PT400' then null;
    end;
  end loop;
  begin
    perform private.clean_profile(legacy || jsonb_build_object('pageLayout', jsonb_build_object('sections',
      (select jsonb_agg(jsonb_build_object('id', n)) from generate_series(1,13) n))));
    raise exception 'Thirteen sections were accepted';
  exception when sqlstate 'PT400' then null;
  end;
  for bad in select value from jsonb_array_elements('[null,[],"bad",false]'::jsonb)
  loop
    begin
      perform private.clean_profile(legacy || jsonb_build_object('commerce', bad));
      raise exception 'Malformed commerce was accepted: %', bad;
    exception when sqlstate 'PT400' then null;
    end;
  end loop;
end;
$$;

rollback;
