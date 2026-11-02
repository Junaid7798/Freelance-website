-- Names that belong to Flought's own hostnames, mailboxes and support surface must never be claimable as creator
-- handles: www, support, mail, notices, status, blog, docs, app, cdn and static.
-- Same body as 20261101000300_reserve_templates_handle.sql plus those names. Keep in step with RESERVED in
-- src/lib/handles.ts. This does not touch any existing profile row; check for existing profiles with these handles
-- before applying (select handle from public.profiles where handle in (...)).
create or replace function private.normalized_handle(p_handle text) returns text
language plpgsql immutable set search_path = '' as $$
declare handle text := lower(regexp_replace(btrim(p_handle), '^@', ''));
begin
  if handle is null or handle !~ '^[a-z0-9][a-z0-9._-]{0,59}$'
    or handle like '%..%' or handle = any(array[
      'api','studio','analytics','audit','pricing','admin','auth','login','signup','settings',
      'billing','help','terms','privacy','claim','__proto__','constructor','prototype','assets','favicon.ico',
      'account','robots.txt','sitemap.xml','opengraph-image','flought-mark.svg','for',
      'signin','sign-in','log-in','sign-up','templates',
      'www','support','mail','notices','status','blog','docs','app','cdn','static'
    ]) then
    raise sqlstate 'PT400' using message = 'Choose a valid profile handle.';
  end if;
  return handle;
end;
$$;
revoke all on function private.normalized_handle(text) from public, anon, authenticated;
