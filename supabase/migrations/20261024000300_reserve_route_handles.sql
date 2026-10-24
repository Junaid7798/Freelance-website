-- Reserve handles that collide with real top-level routes and public files.
-- Same body as 20261019000200_access.sql plus account, robots.txt, sitemap.xml,
-- opengraph-image and flought-mark.svg. Keep in step with RESERVED in src/lib/handles.ts.
create or replace function private.normalized_handle(p_handle text) returns text
language plpgsql immutable set search_path = '' as $$
declare handle text := lower(regexp_replace(btrim(p_handle), '^@', ''));
begin
  if handle is null or handle !~ '^[a-z0-9][a-z0-9._-]{0,59}$'
    or handle like '%..%' or handle = any(array[
      'api','studio','analytics','audit','pricing','admin','auth','login','signup','settings',
      'billing','help','terms','privacy','claim','__proto__','constructor','prototype','assets','favicon.ico',
      'account','robots.txt','sitemap.xml','opengraph-image','flought-mark.svg'
    ]) then
    raise sqlstate 'PT400' using message = 'Choose a valid profile handle.';
  end if;
  return handle;
end;
$$;
revoke all on function private.normalized_handle(text) from public, anon, authenticated;
