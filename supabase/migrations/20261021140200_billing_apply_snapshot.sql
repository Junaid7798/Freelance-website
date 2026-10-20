create or replace function public.billing_apply_snapshot(p_id uuid, p_token uuid, p_snapshot jsonb, p_event_id text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype; receipt jsonb; existing_checkout uuid; chosen_id uuid;
  chosen public.billing_checkouts%rowtype; valid_until timestamptz; slot_number integer; reclaimed boolean;
begin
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
    if entry.product_key = 'founderLifetime' and (receipt->>'settled')::boolean and (receipt->>'paid')::boolean then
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
    provider_session_id = coalesce(provider_session_id,p_snapshot->>'session'),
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
        or public.profile_entitlements.ends_at <= now();
  update public.billing_events set status = 'processed',processed_at = now(),lease_until = null,last_error = null
    where event_id = p_event_id and lease_token = p_token;
  return jsonb_build_object('applied',true);
end;
$$;
revoke all on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) from public, anon, authenticated;
grant execute on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) to service_role;
