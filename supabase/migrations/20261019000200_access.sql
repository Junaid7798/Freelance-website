create function private.confirmed_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare user_id uuid := auth.uid();
begin
  if user_id is null or not exists (
    select 1 from auth.users u where u.id = user_id and u.email_confirmed_at is not null
  ) then
    raise sqlstate 'PT401' using message = 'Confirm your email and sign in to continue.';
  end if;
  return user_id;
end;
$$;
revoke all on function private.confirmed_user() from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;
grant execute on function private.confirmed_user() to authenticated;

create function private.assert_confirmed_user(p_user_id uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_user_id is null or not exists (select 1 from auth.users u
    where u.id = p_user_id and u.email_confirmed_at is not null) then
    raise sqlstate 'PT401' using message = 'Confirm your email and sign in to continue.';
  end if;
end;
$$;
revoke all on function private.assert_confirmed_user(uuid) from public, anon, authenticated;

create policy profiles_owner_read on public.profiles for select to authenticated
  using (owner_user_id = (select private.confirmed_user()));
create policy profile_leads_owner_read on public.profile_leads for select to authenticated
  using (exists (select 1 from public.profiles p
    where p.id = profile_id and p.owner_user_id = (select auth.uid())));
grant select on public.profiles, public.profile_leads to authenticated;

create function private.normalized_handle(p_handle text) returns text
language plpgsql immutable set search_path = '' as $$
declare handle text := lower(regexp_replace(btrim(p_handle), '^@', ''));
begin
  if handle is null or handle !~ '^[a-z0-9][a-z0-9._-]{0,59}$'
    or handle like '%..%' or handle = any(array[
      'api','studio','analytics','audit','pricing','admin','auth','login','signup','settings',
      'billing','help','terms','privacy','claim','__proto__','constructor','prototype','assets','favicon.ico'
    ]) then
    raise sqlstate 'PT400' using message = 'Choose a valid profile handle.';
  end if;
  return handle;
end;
$$;
revoke all on function private.normalized_handle(text) from public, anon, authenticated;

create function private.assert_legacy_owner(p_owner_hash text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_owner_hash is null or p_owner_hash !~ '^[a-f0-9]{64}$' then
    raise sqlstate 'PT403' using message = 'A valid legacy owner session is required.';
  end if;
  if exists (select 1 from private.legacy_claim_history c where c.legacy_owner_hash = p_owner_hash) then
    raise sqlstate 'PT403' using message = 'This browser session has already been claimed. Sign in.';
  end if;
end;
$$;
revoke all on function private.assert_legacy_owner(text) from public, anon, authenticated;
