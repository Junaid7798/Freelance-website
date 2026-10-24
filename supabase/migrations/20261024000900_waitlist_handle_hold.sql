-- The audience pages promise that a handle left on the waitlist is held. capture_waitlist (20261024000700) refuses a
-- handle someone else holds or a profile already uses; this is the other half: a profile cannot take a held handle
-- unless its owner's confirmed account email is the address that holds it. A trigger on public.profiles covers every
-- way a handle can arrive (a new draft or a rename) without replacing save_profile. The error uses the same PT409
-- class as the other handle conflicts, so the Studio shows it where it already shows "handle belongs to another creator".
create function private.enforce_waitlist_handle_hold() returns trigger
language plpgsql security definer set search_path = '' as $$
declare holder text;
begin
  if tg_op = 'UPDATE' and new.handle is not distinct from old.handle then return new; end if;
  select w.email into holder from private.waitlist w where w.handle_reservation = new.handle;
  if holder is null then return new; end if;
  if exists (select 1 from auth.users u where u.id = new.owner_user_id
      and u.email_confirmed_at is not null and lower(u.email) = holder) then
    return new;
  end if;
  raise sqlstate 'PT409' using message = 'That handle is being held for someone else. Choose another.';
end;
$$;
revoke all on function private.enforce_waitlist_handle_hold() from public, anon, authenticated;

create trigger profiles_waitlist_handle_hold before insert or update of handle on public.profiles
  for each row execute function private.enforce_waitlist_handle_hold();
