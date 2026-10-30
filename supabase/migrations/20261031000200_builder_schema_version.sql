-- Builder schema version: a read-only marker the application checks before it turns on freeform (version 2) layout writes.
-- Additive and local-only until the readers -> SQL -> minimum writer 2 -> writer-enable rollout.
-- Reports 2 only when both builder migrations are present (20261029000100 layout reader and 20261031000100 appearance),
-- 1 when only the layout reader is present and 0 otherwise, so applying this file alone can never claim support.

create or replace function public.builder_layout_schema_version() returns integer
language sql stable security definer set search_path = '' as $$
  select case
    when to_regprocedure('private.assert_builder_layout(jsonb)') is not null
      and to_regprocedure('private.assert_builder_appearance(jsonb,text[],text[])') is not null then 2
    when to_regprocedure('private.assert_builder_layout(jsonb)') is not null then 1
    else 0
  end;
$$;

revoke all on function public.builder_layout_schema_version() from public, anon, authenticated;
grant execute on function public.builder_layout_schema_version() to service_role;
