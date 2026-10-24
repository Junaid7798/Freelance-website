-- The early-places count now respects the queued-webhook hold. Forward-only: create or replace of existing functions
-- (same signatures, SECURITY DEFINER, empty search_path, same grants) plus one new private helper.
--
-- 20261024001000 made billing_release_founder_reservations keep an expired, unpaid checkout (and its place) while a
-- payment, subscription, refund or dispute webhook that may belong to it is still queued in billing_events. The public
-- count (billing_early_places_left) and the 'earlyRemaining' field of billing_account_state still counted such a place
-- as open, so the page could show one place too many and a buyer could hit "sold out". Both now treat a place as taken
-- while the same hold applies. The hold predicate lives in one helper, used by the release function and both counts.
-- Nothing else changes: a place is open when it is free, or its unpaid, unclaimed reservation is older than 60 minutes
-- and no queued event may belong to it.

-- True while a queued billing event may belong to the checkout: its hint names the checkout, one of its sessions or its
-- subscription, or it has no checkout id (identified only by the provider's own ids) and was received after the
-- checkout was created. Events leave the queue when processed or dead-lettered, so a hold never lasts long.
create or replace function private.billing_checkout_has_queued_event(p_checkout_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.billing_checkouts c
      join public.billing_events e on e.status in ('pending','retry')
        and e.event_type ~ '^(payment|subscription|refund|dispute)\.'
        and (e.hint->>'checkout' = c.id::text
          or e.hint->>'session' = c.provider_session_id or e.hint->>'session' = any(c.provider_session_history)
          or e.hint->>'subscription' = c.provider_subscription_id
          or (e.hint->>'checkout' is null and e.received_at >= c.created_at))
    where c.id = p_checkout_id
  );
$$;

create or replace function public.billing_release_founder_reservations() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare released integer := 0; expired integer := 0; row record;
begin
  perform pg_advisory_xact_lock(hashtextextended('flought.billing.founder.release', 0));
  for row in
    select fs.slot, c.id as checkout_id from public.founder_slots fs
      join public.billing_checkouts c on c.id = fs.checkout_id
    where c.status in ('creating','ready')
      and c.created_at <= now() - interval '60 minutes' and fs.claimed_at is null
      and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
      and not private.billing_checkout_has_queued_event(c.id)
    for update of fs, c
  loop
    update public.billing_checkouts set founder_slot = coalesce(founder_slot, row.slot) where id = row.checkout_id;
    update public.founder_slots set user_id = null, profile_id = null, checkout_id = null, reserved_at = null
      where slot = row.slot;
    update public.billing_checkouts set status = 'revoked' where id = row.checkout_id and status in ('creating','ready');
    released := released + 1;
  end loop;
  -- A late payment on a revoked checkout still upgrades the profile: billing_apply_snapshot derives
  -- status and entitlement from the payments, not from this flag.
  update public.billing_checkouts c set status = 'revoked'
    where c.status in ('creating','ready') and c.created_at <= now() - interval '60 minutes'
      and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
      and not private.billing_checkout_has_queued_event(c.id);
  get diagnostics expired = row_count;
  return jsonb_build_object('released', released, 'expired', expired);
end;
$$;

create or replace function public.billing_early_places_left() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.founder_slots fs
  where fs.user_id is null or (
    fs.claimed_at is null and exists (
      select 1 from public.billing_checkouts c where c.id = fs.checkout_id
        and c.status in ('creating','ready')
        and c.created_at <= now() - interval '60 minutes'
        and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
        and not private.billing_checkout_has_queued_event(c.id)
    )
  );
$$;

create or replace function public.billing_account_state(p_account_id uuid, p_profile_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare entitlement public.profile_entitlements%rowtype; checkout public.billing_checkouts%rowtype;
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null)
    or not exists (select 1 from public.profiles where id = p_profile_id and owner_user_id = p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to a verified account.';
  end if;
  select * into entitlement from public.profile_entitlements where profile_id = p_profile_id;
  select * into checkout from public.billing_checkouts where profile_id = p_profile_id
    and environment = (select billing_environment from private.runtime_config where id)
    order by created_at desc limit 1;
  return jsonb_build_object('profileId',p_profile_id,'plan',case when entitlement.tier = 'pro'
      and entitlement.status = 'active' and (entitlement.ends_at is null or entitlement.ends_at > now()) then 'pro' else 'free' end,
    'validUntil',entitlement.ends_at,'checkoutStatus',checkout.status,'customer',checkout.customer_id,
    'billingEnvironment',(select billing_environment from private.runtime_config where id),
    'earlyRemaining',(
      select count(*)::integer from public.founder_slots fs
      where fs.user_id is null or (
        fs.claimed_at is null and exists (
          select 1 from public.billing_checkouts c where c.id = fs.checkout_id
            and c.status in ('creating','ready')
            and c.created_at <= now() - interval '60 minutes'
            and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
            and not private.billing_checkout_has_queued_event(c.id)
        )
      )
    ));
end;
$$;

revoke all on function private.billing_checkout_has_queued_event(uuid) from public, anon, authenticated;
revoke all on function public.billing_release_founder_reservations() from public, anon, authenticated;
revoke all on function public.billing_early_places_left() from public, anon, authenticated;
revoke all on function public.billing_account_state(uuid,uuid) from public, anon, authenticated;
grant execute on function private.billing_checkout_has_queued_event(uuid) to service_role;
grant execute on function public.billing_release_founder_reservations() to service_role;
grant execute on function public.billing_early_places_left() to service_role;
grant execute on function public.billing_account_state(uuid,uuid) to service_role;
