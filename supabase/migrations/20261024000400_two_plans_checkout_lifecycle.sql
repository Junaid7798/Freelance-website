-- Two plans only (Pro monthly $6, Pro annual $48) plus the early-customer annual price ($36, first 100).
-- Also closes H4 (a stale unpaid checkout locked its product for that profile forever) and
-- M3 (a payment on an earlier session of a revived checkout was dead-lettered).
--
-- The 100 rows in founder_slots are kept and now count early-customer annual purchases. Old product
-- keys stay allowed in the check constraint so existing rows remain valid; new checkouts cannot use them.

alter table public.billing_checkouts drop constraint if exists billing_checkouts_product_key_check;
alter table public.billing_checkouts add constraint billing_checkouts_product_key_check
  check (product_key in ('proMonthly','proAnnual','proAnnualEarly','founderLifetime','lifetime'));

-- M3: every session a checkout has ever had, so a payment on an earlier session still finds it.
alter table public.billing_checkouts add column if not exists provider_session_history text[] not null default '{}';
update public.billing_checkouts set provider_session_history = array[provider_session_id]
  where provider_session_id is not null and not (provider_session_id = any(provider_session_history));

create or replace function public.billing_attach_checkout(p_id uuid, p_session text, p_url text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.billing_checkouts set provider_session_id = p_session, checkout_url = p_url,
    provider_session_history = case when p_session = any(provider_session_history) then provider_session_history
      else provider_session_history || p_session end,
    status = case when status = 'creating' then 'ready' else status end
    where id = p_id and (provider_session_id is null or provider_session_id = p_session);
  if not found then raise sqlstate 'PT409' using message = 'Checkout session conflict.'; end if;
  return jsonb_build_object('attached',true);
end;
$$;

create or replace function public.billing_find_checkout(p_id uuid default null, p_session text default null,
  p_subscription text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(c) from public.billing_checkouts c where c.id = p_id or c.provider_session_id = p_session
    or p_session = any(c.provider_session_history) or c.provider_subscription_id = p_subscription limit 1;
$$;

-- H4: reservations and unpaid checkouts of every product expire after 60 minutes, not only founder ones.
-- The name is kept because the reconcile route and tests call it; it now serves the early-customer slots too.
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
      and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid);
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
        )
      )
    ));
end;
$$;

create or replace function public.billing_queue_health() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'deadEvents',(select count(*) from public.billing_events where status = 'dead'),
    'overdueEvents',(select count(*) from public.billing_events where status in ('pending','retry') and received_at < now() - interval '15 minutes'),
    'uncertainCheckouts',(select count(*) from public.billing_checkouts where status = 'creating' and created_at < now() - interval '15 minutes'),
    'unresolvedEvents',(select count(*) from public.billing_events where status in ('pending','retry') and last_error = 'checkout_unresolved'),
    'founderUnassigned',(
      select count(*) from public.billing_checkouts c
      where c.product_key in ('proAnnualEarly','founderLifetime')
        and (c.status = 'paid' or exists (
          select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid))
        and not exists (select 1 from public.founder_slots fs where fs.checkout_id = c.id)
    )
  );
$$;

create or replace function public.billing_apply_snapshot(p_id uuid, p_token uuid, p_snapshot jsonb, p_event_id text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype; receipt jsonb; existing_checkout uuid; chosen_id uuid;
  chosen public.billing_checkouts%rowtype; valid_until timestamptz; slot_number integer; reclaimed boolean;
begin
  -- Same lock and order as billing_prepare_checkout, so the checkout and slot rows are never locked in opposite orders.
  perform pg_advisory_xact_lock(hashtextextended('flought.billing.checkout', 0));
  select * into entry from public.billing_checkouts where id = p_id
    and reconcile_token = p_token and reconcile_until > now() for update;
  if entry.id is null then raise sqlstate 'PT409' using message = 'Stale billing reconciliation.'; end if;
  if not exists (select 1 from private.runtime_config where id and billing_environment = entry.environment) then
    raise sqlstate 'PT503' using message = 'Billing environment mismatch.';
  end if;
  if p_event_id is not null and not exists (select 1 from public.billing_events where event_id = p_event_id
      and lease_token = p_token and lease_until > now() and status in ('pending','retry')) then
    raise sqlstate 'PT409' using message = 'Stale billing event lease.';
  end if;
  for receipt in select value from jsonb_array_elements(p_snapshot->'payments') loop
    reclaimed := false;
    select checkout_id into existing_checkout from public.billing_payments where payment_id = receipt->>'paymentId';
    if existing_checkout is not null and existing_checkout <> entry.id then
      raise sqlstate 'PT409' using message = 'Provider payment checkout conflict.';
    end if;
    insert into public.billing_payments(payment_id,checkout_id,paid,starts_at,ends_at)
      values (receipt->>'paymentId',entry.id,(receipt->>'paid')::boolean,
        (receipt->>'validFrom')::timestamptz,(receipt->>'validUntil')::timestamptz)
      on conflict (payment_id) do update set paid = excluded.paid, starts_at = excluded.starts_at,
        ends_at = excluded.ends_at, updated_at = now();
    if entry.product_key in ('proAnnualEarly','founderLifetime') and (receipt->>'settled')::boolean and (receipt->>'paid')::boolean then
      if exists (select 1 from public.founder_slots where checkout_id = entry.id) then
        update public.founder_slots set claimed_at = coalesce(claimed_at, now()) where checkout_id = entry.id;
        reclaimed := true;
      elsif entry.founder_slot is not null then
        update public.founder_slots set user_id = entry.user_id, profile_id = entry.profile_id, checkout_id = entry.id,
          reserved_at = coalesce(reserved_at, now()), claimed_at = now()
          where slot = entry.founder_slot and user_id is null;
        if found then reclaimed := true; end if;
      end if;
      if not reclaimed then
        select fs.slot into slot_number from public.founder_slots fs where fs.user_id is null order by fs.slot limit 1 for update;
        if slot_number is not null then
          update public.founder_slots set user_id = entry.user_id, profile_id = entry.profile_id, checkout_id = entry.id,
            reserved_at = coalesce(reserved_at, now()), claimed_at = now() where slot = slot_number;
        end if;
      end if;
    end if;
  end loop;
  update public.billing_checkouts set customer_id = coalesce(p_snapshot->>'customer',customer_id),
    -- A revived checkout is detached on purpose (its old sessions are in the history), so an old-session
    -- payment must not claim the current-session slot before billing_attach_checkout writes the new one.
    provider_session_id = case when provider_session_id is null and cardinality(provider_session_history) = 0
      then p_snapshot->>'session' else provider_session_id end,
    provider_session_history = case when p_snapshot->>'session' is null or p_snapshot->>'session' = any(provider_session_history)
      then provider_session_history else provider_session_history || (p_snapshot->>'session') end,
    provider_subscription_id = coalesce(provider_subscription_id,p_snapshot->>'subscription'),
    subscription_status = coalesce(p_snapshot->>'subscriptionStatus',subscription_status),
    status = case when p_snapshot->>'subscriptionStatus' in ('cancelled','expired') then 'revoked'
      when exists (select 1 from public.billing_payments where checkout_id = entry.id and paid) then 'paid'
      when status = 'paid' then 'revoked' else status end,
    reconciled_at = now(), reconcile_until = null where id = entry.id;
  select c.id, p.ends_at into chosen_id, valid_until from public.billing_checkouts c
    join public.billing_payments p on p.checkout_id = c.id
    where c.profile_id = entry.profile_id and c.environment = entry.environment and p.paid
      and (p.starts_at is null or p.starts_at <= now()) and (p.ends_at is null or p.ends_at > now())
      and (c.provider_subscription_id is null or c.subscription_status in ('active','past_due','failed'))
    order by p.ends_at desc nulls first limit 1;
  select * into chosen from public.billing_checkouts where id = chosen_id;
  insert into public.profile_entitlements(profile_id,tier,status,source,ends_at,provider_customer_id,provider_subscription_id)
    values (entry.profile_id,case when chosen.id is null then 'free' else 'pro' end,
      case when chosen.id is null then 'inactive' else 'active' end,'dodo',valid_until,chosen.customer_id,chosen.provider_subscription_id)
    on conflict (profile_id) do update set tier = excluded.tier,status = excluded.status,source = 'dodo',
      ends_at = excluded.ends_at,provider_customer_id = excluded.provider_customer_id,
      provider_subscription_id = excluded.provider_subscription_id,updated_at = now()
      where public.profile_entitlements.source = 'dodo' or public.profile_entitlements.status <> 'active'
        or public.profile_entitlements.ends_at <= now()
        or (public.profile_entitlements.source = 'trial' and excluded.status = 'active' and excluded.tier = 'pro');
  update public.billing_events set status = 'processed',processed_at = now(),lease_until = null,last_error = null
    where event_id = p_event_id and lease_token = p_token;
  return jsonb_build_object('applied',true);
end;
$$;

revoke all on function public.billing_attach_checkout(uuid,text,text) from public, anon, authenticated;
revoke all on function public.billing_find_checkout(uuid,text,text) from public, anon, authenticated;
revoke all on function public.billing_release_founder_reservations() from public, anon, authenticated;
revoke all on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) from public, anon, authenticated;
revoke all on function public.billing_account_state(uuid,uuid) from public, anon, authenticated;
revoke all on function public.billing_queue_health() from public, anon, authenticated;
revoke all on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) from public, anon, authenticated;
grant execute on function public.billing_attach_checkout(uuid,text,text) to service_role;
grant execute on function public.billing_find_checkout(uuid,text,text) to service_role;
grant execute on function public.billing_release_founder_reservations() to service_role;
grant execute on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) to service_role;
grant execute on function public.billing_account_state(uuid,uuid) to service_role;
grant execute on function public.billing_queue_health() to service_role;
grant execute on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) to service_role;
