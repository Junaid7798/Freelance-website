-- Billing edge cases found in the review of 20261024000400 and 20261024000600. Forward-only: create or replace of
-- existing functions, same signatures, SECURITY DEFINER, empty search_path and the same grants.
--
-- 1. billing_release_founder_reservations no longer frees a place (or revokes a checkout) while a payment,
--    subscription, refund or dispute webhook that may belong to it is still queued in billing_events. The customer
--    has paid, the webhook just has not been processed yet; releasing would give the place away (oversell past 100).
-- 2. billing_prepare_checkout refuses a new checkout on a profile that already has a paid checkout of the other
--    plan (monthly against annual), which would give one profile two live subscriptions.
-- 3. billing_find_checkout is deterministic: exact id, then current session, then an earlier session, then subscription.
-- 4. billing_reconcile_candidates skips abandoned checkouts: revoked, older than 30 days and never paid or refunded.
--
-- Not changed: a refunded or charged-back early purchase keeps its claimed place. docs/operations/billing.md
-- ("refunds/disputes never recycle a claimed slot") and docs/PRICING.md make that the policy.

create or replace function public.billing_find_checkout(p_id uuid default null, p_session text default null,
  p_subscription text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(c) from public.billing_checkouts c where c.id = p_id or c.provider_session_id = p_session
    or p_session = any(c.provider_session_history) or c.provider_subscription_id = p_subscription
  order by coalesce(c.id = p_id, false) desc, coalesce(c.provider_session_id = p_session, false) desc,
    coalesce(p_session = any(c.provider_session_history), false) desc,
    coalesce(c.provider_subscription_id = p_subscription, false) desc, c.created_at desc, c.id
  limit 1;
$$;

-- A queued event may belong to a checkout when its hint names the checkout, one of its sessions or its subscription.
-- A hint with no checkout id (a payment or subscription event identified only by the provider's own ids) cannot be
-- attributed in SQL, so any such event received after the checkout was created holds it too. Events leave the
-- queue when processed or dead-lettered (8 attempts), so a hold never lasts long.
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
      and not exists (select 1 from public.billing_events e
        where e.status in ('pending','retry') and e.event_type ~ '^(payment|subscription|refund|dispute)\.'
          and (e.hint->>'checkout' = c.id::text
            or e.hint->>'session' = c.provider_session_id or e.hint->>'session' = any(c.provider_session_history)
            or e.hint->>'subscription' = c.provider_subscription_id
            or (e.hint->>'checkout' is null and e.received_at >= c.created_at)))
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
      and not exists (select 1 from public.billing_events e
        where e.status in ('pending','retry') and e.event_type ~ '^(payment|subscription|refund|dispute)\.'
          and (e.hint->>'checkout' = c.id::text
            or e.hint->>'session' = c.provider_session_id or e.hint->>'session' = any(c.provider_session_history)
            or e.hint->>'subscription' = c.provider_subscription_id
            or (e.hint->>'checkout' is null and e.received_at >= c.created_at)));
  get diagnostics expired = row_count;
  return jsonb_build_object('released', released, 'expired', expired);
end;
$$;

create or replace function public.billing_prepare_checkout(p_account_id uuid, p_profile_id uuid, p_product text,
  p_request_key uuid, p_provider_product text, p_amount integer, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype; slot_number integer; existing_slot public.founder_slots%rowtype;
  newer public.billing_checkouts%rowtype;
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise sqlstate 'PT403' using message = 'Confirm your email before checkout.';
  end if;
  if not exists (select 1 from public.profiles where id = p_profile_id and owner_user_id = p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to your account.';
  end if;
  if not exists (select 1 from private.runtime_config where id and billing_environment = p_environment) then
    raise sqlstate 'PT503' using message = 'Billing environment needs operator verification.';
  end if;
  if p_amount <> (case p_product when 'proMonthly' then 600 when 'proAnnual' then 4800
      when 'proAnnualEarly' then 3600 else -1 end) then
    raise sqlstate 'PT400' using message = 'Invalid billing product.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('flought.billing.checkout', 0));
  perform public.billing_release_founder_reservations();
  select * into entry from public.billing_checkouts where user_id = p_account_id and request_key = p_request_key;
  if entry.id is not null then
    if entry.profile_id <> p_profile_id or entry.product_key <> p_product or entry.environment <> p_environment then
      raise sqlstate 'PT409' using message = 'This request key was already used for another checkout.';
    end if;
    if entry.status in ('creating','ready') then
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
    if entry.status = 'paid' or exists (select 1 from public.billing_payments p where p.checkout_id = entry.id and p.paid) then
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
    if entry.status = 'revoked' then
      -- A stale tab retrying an old key after a newer checkout opened: hand back the newer one instead of
      -- reviving this row into the one-active-checkout-per-product index.
      select * into newer from public.billing_checkouts where profile_id = entry.profile_id
        and product_key = entry.product_key and status in ('creating','ready','paid') and id <> entry.id limit 1;
      if newer.id is not null then return jsonb_build_object('checkout',to_jsonb(newer),'create',false); end if;
      if exists (select 1 from public.billing_checkouts c where c.profile_id = entry.profile_id
          and c.status = 'paid' and c.id <> entry.id) then
        raise sqlstate 'PT409' using message = 'This profile already has an active Pro plan. Cancel it before choosing a different plan.';
      end if;
      if entry.provider_subscription_id is null then
        -- Never subscribed: reopen the row. The session history is kept so a payment on an old session is still
        -- matched to this checkout. The provider product and amount are refreshed because the Dodo products or
        -- the prices may have changed since the row was created.
        update public.billing_checkouts set status = 'creating', provider_session_id = null, checkout_url = null,
          customer_id = null, reconcile_token = null, reconcile_until = null, reconciled_at = null, created_at = now(),
          provider_product_id = p_provider_product, amount_cents = p_amount
          where id = entry.id returning * into entry;
        if p_product = 'proAnnualEarly' then
          if exists (select 1 from public.founder_slots where user_id = p_account_id
              and (claimed_at is not null or checkout_id is distinct from entry.id)) then
            raise sqlstate 'PT409' using message = case when exists (select 1 from public.founder_slots
              where user_id = p_account_id and claimed_at is null) then 'The early-customer price belongs to another profile of your account.'
              else 'The early-customer price is sold out.' end;
          end if;
          slot_number := entry.founder_slot;
          if slot_number is not null then
            perform 1 from public.founder_slots where slot = slot_number and user_id is null for update;
            if not found then slot_number := null; end if;
          end if;
          if slot_number is null then
            select fs.slot into slot_number from public.founder_slots fs where fs.user_id is null order by fs.slot limit 1 for update;
          end if;
          if slot_number is null then raise sqlstate 'PT409' using message = 'The early-customer price is sold out.'; end if;
          update public.founder_slots set user_id = p_account_id, profile_id = p_profile_id, checkout_id = entry.id,
            reserved_at = now() where slot = slot_number;
          update public.billing_checkouts set founder_slot = slot_number where id = entry.id returning * into entry;
        end if;
        return jsonb_build_object('checkout',to_jsonb(entry),'create',true);
      end if;
      -- It had a subscription that has since ended. Reviving it would point the new payment at the old
      -- subscription, so retire it (it keeps its subscription and sessions for late provider events), free the
      -- request key, and fall through to a fresh checkout row below.
      update public.billing_checkouts set request_key = gen_random_uuid() where id = entry.id;
    else
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
  end if;
  select * into entry from public.billing_checkouts where user_id = p_account_id and product_key = p_product
    and environment = p_environment and status in ('creating','ready')
    and created_at > now() - interval '60 minutes' order by created_at desc limit 1;
  if entry.id is not null then
    if entry.profile_id <> p_profile_id then
      raise sqlstate 'PT409' using message = 'You already have a pending checkout for this product on another profile.';
    end if;
    return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
  end if;
  -- Standard and early annual are one product to the customer: never open a second annual subscription.
  select * into entry from public.billing_checkouts where profile_id = p_profile_id
    and product_key = any(case when p_product in ('proAnnual','proAnnualEarly') then array['proAnnual','proAnnualEarly']
      else array[p_product] end)
    and status in ('creating','ready','paid') order by created_at desc limit 1;
  if entry.id is not null then return jsonb_build_object('checkout',to_jsonb(entry),'create',false); end if;
  -- A paid subscription on the other plan (monthly against annual) also blocks: opening a second one would bill the
  -- customer twice, and there is no plan-switch flow. An unpaid checkout on the other plan does not block, so a
  -- visitor who abandoned monthly can still pick annual; whichever one is paid first holds the profile.
  if exists (select 1 from public.billing_checkouts c where c.profile_id = p_profile_id and c.status = 'paid') then
    raise sqlstate 'PT409' using message = 'This profile already has an active Pro plan. Cancel it before choosing a different plan.';
  end if;
  if p_product = 'proAnnualEarly' then
    select * into existing_slot from public.founder_slots where user_id = p_account_id;
    if existing_slot.checkout_id is not null then
      if existing_slot.profile_id <> p_profile_id then
        raise sqlstate 'PT409' using message = 'The early-customer price belongs to another profile of your account.';
      end if;
      -- A claimed slot whose subscription has ended: the early price lasts only while the customer stays subscribed.
      if existing_slot.claimed_at is not null then
        raise sqlstate 'PT409' using message = 'The early-customer price is sold out.';
      end if;
      select * into entry from public.billing_checkouts where id = existing_slot.checkout_id;
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
    select fs.slot into slot_number from public.founder_slots fs where fs.user_id is null order by fs.slot limit 1 for update;
    if slot_number is null then raise sqlstate 'PT409' using message = 'The early-customer price is sold out.'; end if;
  end if;
  insert into public.billing_checkouts(user_id,profile_id,request_key,product_key,provider_product_id,amount_cents,environment,founder_slot)
    values (p_account_id,p_profile_id,p_request_key,p_product,p_provider_product,p_amount,p_environment,slot_number) returning * into entry;
  if slot_number is not null then
    update public.founder_slots set user_id = p_account_id, profile_id = p_profile_id, checkout_id = entry.id,
      reserved_at = now() where slot = slot_number;
  end if;
  return jsonb_build_object('checkout',to_jsonb(entry),'create',true);
end;
$$;


-- Abandoned history is not re-checked with the provider every 15 minutes: a checkout that was revoked more than
-- 30 days ago and never recorded a payment cannot change state. Anything with a payment row (refunds, disputes that
-- can be won later), anything not revoked, and anything recent stays in the rotation. Webhooks still resolve any
-- checkout through billing_find_checkout whatever its age.
create or replace function public.billing_reconcile_candidates(p_environment text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from (
    select k.id from public.billing_checkouts k where k.environment = p_environment
      and (k.reconcile_until is null or k.reconcile_until < now())
      and (k.reconciled_at is null or k.reconciled_at < now() - interval '15 minutes')
      and (k.status <> 'revoked' or k.created_at > now() - interval '30 days'
        or exists (select 1 from public.billing_payments p where p.checkout_id = k.id))
    order by k.reconciled_at nulls first, k.created_at limit 3
  ) c;
$$;

revoke all on function public.billing_find_checkout(uuid,text,text) from public, anon, authenticated;
revoke all on function public.billing_release_founder_reservations() from public, anon, authenticated;
revoke all on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) from public, anon, authenticated;
revoke all on function public.billing_reconcile_candidates(text) from public, anon, authenticated;
grant execute on function public.billing_find_checkout(uuid,text,text) to service_role;
grant execute on function public.billing_release_founder_reservations() to service_role;
grant execute on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) to service_role;
grant execute on function public.billing_reconcile_candidates(text) to service_role;
