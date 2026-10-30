-- 20261024000200 (import on every plan) and 20261024000300 (reserved route handles).
begin;

do $$
declare
  previous jsonb := '{"username":"alexrivera","blocks":[],"importedFrom":null}';
  imported jsonb := '{"username":"alexrivera","blocks":[],"importedFrom":"linktree"}';
  pixels   jsonb := '{"username":"alexrivera","blocks":[],"pixelConfig":{"metaPixelId":"123456"}}';
  h text;
begin
  -- A changed importedFrom no longer needs a paid plan.
  perform private.check_paid_fields(imported, previous);
  perform private.check_paid_fields(previous, imported);

  -- Control: the function is live and still protects paid-only configuration.
  begin
    perform private.check_paid_fields(pixels, previous);
    raise exception 'FAIL: changing pixelConfig should still be paid-only';
  exception when sqlstate 'PT403' then null; end;

  foreach h in array array['account','robots.txt','sitemap.xml','opengraph-image','flought-mark.svg',
      'ACCOUNT','@account','studio','login','signup','signin','sign-in','log-in','sign-up','@Sign-In'] loop
    begin
      perform private.normalized_handle(h);
      raise exception 'FAIL: handle % should be reserved', h;
    exception when sqlstate 'PT400' then null; end;
  end loop;

  if private.normalized_handle('alexrivera') <> 'alexrivera' then
    raise exception 'FAIL: alexrivera should be accepted unchanged';
  end if;
  if private.normalized_handle('@Alex.Rivera_1') <> 'alex.rivera_1' then
    raise exception 'FAIL: handle should be lowercased and the @ stripped';
  end if;
end $$;

rollback;
