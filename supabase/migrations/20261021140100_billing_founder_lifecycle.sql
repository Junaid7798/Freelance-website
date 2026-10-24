alter table public.billing_checkouts add column if not exists founder_slot integer
  check (founder_slot is null or founder_slot between 1 and 100);

create or replace function public.billing_release_founder_reservations() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare released integer := 0; row record;
begin
  perform pg_advisory_xact_lock(hashtextextended('flought.billing.founder.release', 0));
  for row in
    select fs.slot, c.id as checkout_id from public.founder_slots fs
      join public.billing_checkouts c on c.id = fs.checkout_id
    where c.product_key = 'founderLifetime' and c.status in ('creating','ready')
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
  return jsonb_build_object('released', released);
end;
$$;

create or replace function public.billing_prepare_checkout(p_account_id uuid, p_profile_id uuid, p_product text,
  p_request_key uuid, p_provider_product text, p_amount integer, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype; slot_number integer; existing_slot public.founder_slots%rowtype;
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
  if p_amount <> (case p_product when 'proMonthly' then 599 when 'proAnnual' then 4900
      when 'founderLifetime' then 9900 when 'lifetime' then 19900 else -1 end) then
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
      update public.billing_checkouts set status = 'creating', provider_session_id = null, checkout_url = null,
        customer_id = null, reconcile_token = null, reconcile_until = null, reconciled_at = null, created_at = now()
        where id = entry.id returning * into entry;
      if p_product = 'founderLifetime' then
        slot_number := entry.founder_slot;
        if slot_number is not null then
          perform 1 from public.founder_slots where slot = slot_number and user_id is null for update;
          if not found then slot_number := null; end if;
        end if;
        if slot_number is null then
          select fs.slot into slot_number from public.founder_slots fs where fs.user_id is null order by fs.slot limit 1 for update;
        end if;
        if slot_number is null then raise sqlstate 'PT409' using message = 'Founder allocation is full. Choose the standard lifetime plan.'; end if;
        update public.founder_slots set user_id = p_account_id, profile_id = p_profile_id, checkout_id = entry.id,
          reserved_at = now() where slot = slot_number;
        update public.billing_checkouts set founder_slot = slot_number where id = entry.id returning * into entry;
      end if;
      return jsonb_build_object('checkout',to_jsonb(entry),'create',true);
    end if;
    return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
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
  select * into entry from public.billing_checkouts where profile_id = p_profile_id
    and product_key = p_product and status in ('creating','ready','paid');
  if entry.id is not null then return jsonb_build_object('checkout',to_jsonb(entry),'create',false); end if;
  if p_product = 'founderLifetime' then
    select * into existing_slot from public.founder_slots where user_id = p_account_id;
    if existing_slot.checkout_id is not null then
      if existing_slot.profile_id <> p_profile_id then
        raise sqlstate 'PT409' using message = 'Your founder allocation belongs to another profile. Choose the standard lifetime plan.';
      end if;
      select * into entry from public.billing_checkouts where id = existing_slot.checkout_id;
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
    select fs.slot into slot_number from public.founder_slots fs where fs.user_id is null order by fs.slot limit 1 for update;
    if slot_number is null then raise sqlstate 'PT409' using message = 'Founder allocation is full. Choose the standard lifetime plan.'; end if;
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
    'founderRemaining',(
      select count(*)::integer from public.founder_slots fs
      where fs.user_id is null or (
        fs.claimed_at is null and exists (
          select 1 from public.billing_checkouts c where c.id = fs.checkout_id
            and c.product_key = 'founderLifetime' and c.status in ('creating','ready')
            and c.created_at <= now() - interval '60 minutes'
            and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
        )
      )
    ));
end;
$$;

revoke all on function public.billing_release_founder_reservations() from public, anon, authenticated;
revoke all on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) from public, anon, authenticated;
revoke all on function public.billing_account_state(uuid,uuid) from public, anon, authenticated;
grant execute on function public.billing_release_founder_reservations() to service_role;
grant execute on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) to service_role;
grant execute on function public.billing_account_state(uuid,uuid) to service_role;
