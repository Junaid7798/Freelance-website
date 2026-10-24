-- Linktree import is available on every plan (docs/DECISIONS_2026-10-24.md row 3).
-- Same body as 20261020001000_launch_gates.sql minus the importedFrom check.
create or replace function private.check_paid_fields(p_profile jsonb,p_previous jsonb) returns void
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
