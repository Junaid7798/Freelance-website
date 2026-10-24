-- 20261024000500: after the trial a free page keeps what it has but cannot add beyond 5 links.
begin;

do $$
declare
  pid uuid := gen_random_uuid();
  six jsonb := '{"blocks":[{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"bento_card"}]}';
  five jsonb := '{"blocks":[{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"bento_card"}]}';
  seven jsonb := '{"blocks":[{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"},{"type":"link"}]}';
begin
  update private.runtime_config set quota_enforcement = true, trials_enabled = true where id;

  -- Five links are allowed, a sixth is refused with the 5-link message.
  perform private.check_profile_quota(pid, five, null, false, null);
  begin
    perform private.check_profile_quota(pid, six, null, false, null);
    raise exception 'FAIL: a sixth link should be refused after the trial';
  exception when sqlstate 'PT403' then
    if sqlerrm not like '%up to 5 destination links%' then raise exception 'FAIL: wrong message: %', sqlerrm; end if;
  end;

  -- A page that already has seven keeps them and may save, but cannot add an eighth.
  perform private.check_profile_quota(pid, seven, seven, false, null);
  begin
    perform private.check_profile_quota(pid, jsonb_set(seven, '{blocks}', (seven -> 'blocks') || '{"type":"link"}'::jsonb), seven, false, null);
    raise exception 'FAIL: adding beyond the existing count should be refused';
  exception when sqlstate 'PT403' then null; end;

  -- Before trials are switched on the legacy floor of 15 still applies.
  update private.runtime_config set trials_enabled = false where id;
  perform private.check_profile_quota(pid, seven, null, false, null);
end $$;

rollback;
