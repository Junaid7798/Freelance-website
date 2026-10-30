begin;
do $$
begin
  assert public.builder_layout_schema_version() = 2, 'both builder migrations applied reports schema version 2';
  assert has_function_privilege('service_role', 'public.builder_layout_schema_version()', 'execute'), 'service role can read the schema version';
  assert not has_function_privilege('anon', 'public.builder_layout_schema_version()', 'execute'), 'anon cannot read the schema version';
  assert not has_function_privilege('authenticated', 'public.builder_layout_schema_version()', 'execute'), 'authenticated cannot read the schema version';
  assert not has_function_privilege('public', 'public.builder_layout_schema_version()', 'execute'), 'PUBLIC cannot read the schema version';
  assert (select prosecdef and provolatile = 's' and proconfig = array['search_path=""'] from pg_proc
    where oid = 'public.builder_layout_schema_version()'::regprocedure), 'security definer, stable, search_path pinned';
  -- Out-of-order or partial application must never claim version 2.
  drop function private.assert_builder_appearance(jsonb, text[], text[]);
  assert public.builder_layout_schema_version() = 1, 'layout reader without appearance reports 1';
  drop function private.assert_builder_layout(jsonb);
  assert public.builder_layout_schema_version() = 0, 'no builder validator reports 0';
end;
$$;
rollback;
