-- /for/influencers, /for/musicians and /for/visual-makers add a top-level "for" route, so "for" becomes a reserved
-- handle. Same body as 20261024000300_reserve_route_handles.sql plus 'for'. Keep in step with RESERVED in src/lib/handles.ts.
create or replace function private.normalized_handle(p_handle text) returns text
language plpgsql immutable set search_path = '' as $$
declare handle text := lower(regexp_replace(btrim(p_handle), '^@', ''));
begin
  if handle is null or handle !~ '^[a-z0-9][a-z0-9._-]{0,59}$'
    or handle like '%..%' or handle = any(array[
      'api','studio','analytics','audit','pricing','admin','auth','login','signup','settings',
      'billing','help','terms','privacy','claim','__proto__','constructor','prototype','assets','favicon.ico',
      'account','robots.txt','sitemap.xml','opengraph-image','flought-mark.svg','for'
    ]) then
    raise sqlstate 'PT400' using message = 'Choose a valid profile handle.';
  end if;
  return handle;
end;
$$;
revoke all on function private.normalized_handle(text) from public, anon, authenticated;

-- Waitlist for the three audience pages (influencers, musicians, visual makers) and the optional
-- handle reservation. The table is private: row level security is on and there are no policies, so only the
-- function below (and the table owner) can touch it. The function is callable by the service role only,
-- the same rule as 20261024000100_lock_public_rpcs.sql, because the app route is the only caller and it
-- carries the same-origin check and the rate limit.
create table private.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email)) and length(email) <= 254),
  audience text not null check (audience in ('influencers', 'musicians', 'visual-makers', 'general')),
  handle_reservation text unique check (handle_reservation is null or handle_reservation ~ '^[a-z0-9][a-z0-9._-]{0,59}$'),
  source text check (source is null or length(source) <= 60),
  created_at timestamptz not null default now()
);
alter table private.waitlist enable row level security;
revoke all on private.waitlist from public, anon, authenticated;

create function public.capture_waitlist(p_email text, p_audience text, p_handle text default null, p_source text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  email_address text := lower(btrim(p_email));
  reservation text;
  source_tag text := nullif(btrim(p_source), '');
  entry private.waitlist%rowtype;
begin
  if email_address is null or length(email_address) > 254
    or email_address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise sqlstate 'PT400' using message = 'Enter a valid email address.';
  end if;
  if p_audience is null or p_audience not in ('influencers', 'musicians', 'visual-makers', 'general') then
    raise sqlstate 'PT400' using message = 'Choose a valid audience.';
  end if;
  -- A source tag that is not a short plain label is dropped rather than refused.
  if source_tag is not null and source_tag !~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,59}$' then source_tag := null; end if;
  -- normalized_handle raises PT400 for a malformed or reserved handle.
  if nullif(btrim(p_handle), '') is not null then reservation := private.normalized_handle(p_handle); end if;

  select * into entry from private.waitlist w where w.email = email_address;

  -- One reservation per handle, and never a handle a profile already uses. The holder repeating its own
  -- request is not a conflict. The answer does not depend on whether the address was already on the list.
  if reservation is not null and entry.handle_reservation is distinct from reservation then
    if exists (select 1 from public.profiles p where p.handle = reservation)
      or exists (select 1 from private.waitlist w where w.handle_reservation = reservation) then
      raise sqlstate 'PT409' using message = 'That handle is already reserved. Choose another or leave it blank.';
    end if;
  end if;

  begin
    if entry.id is null then
      insert into private.waitlist(email, audience, handle_reservation, source)
        values (email_address, p_audience, reservation, source_tag)
        on conflict (email) do nothing;
    elsif reservation is not null and entry.handle_reservation is null then
      update private.waitlist set handle_reservation = reservation where id = entry.id;
    end if;
  exception when unique_violation then
    raise sqlstate 'PT409' using message = 'That handle is already reserved. Choose another or leave it blank.';
  end;
end;
$$;
revoke all on function public.capture_waitlist(text, text, text, text) from public, anon, authenticated;
grant execute on function public.capture_waitlist(text, text, text, text) to service_role;
