-- 20261025000200: renewal reminder emails and cancel-at-period-end support.
--
-- (1) billing_checkouts remembers what the provider says about the end of the current period
--     (cancel_at_period_end, next_billing_at). Reconciliation writes them; nothing else does.
-- (2) private.mail_outbox can also hold renewal reminders (kind = 'renewal_reminder'), one per checkout
--     and renewal date, so rerunning the queue job never creates a second email.
-- (3) service-only functions: record the terms, list an account's subscriptions, queue and claim reminders.
-- Entitlement logic (billing_apply_snapshot) is unchanged: a cancel-at-period-end subscription stays
-- 'active' at the provider and keeps Pro until the paid service period ends.

alter table public.billing_checkouts
  add column cancel_at_period_end boolean not null default false,
  add column next_billing_at timestamptz;

alter table private.mail_outbox alter column lead_id drop not null;
alter table private.mail_outbox
  add column kind text not null default 'subscriber' check (kind in ('subscriber','renewal_reminder')),
  add column checkout_id uuid references public.billing_checkouts(id) on delete cascade,
  add column renews_at timestamptz,
  add column claimed_at timestamptz;
alter table private.mail_outbox add constraint mail_outbox_kind_shape check (
  (kind = 'subscriber' and lead_id is not null)
  or (kind = 'renewal_reminder' and checkout_id is not null and renews_at is not null));
create unique index mail_outbox_one_reminder_per_renewal on private.mail_outbox(checkout_id, renews_at)
  where kind = 'renewal_reminder';

-- Subscriber notices only: reminders have their own claim function.
create or replace function public.claim_mail_notices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  with claimed as (
    update private.mail_outbox set status = 'sending', claimed_at = now()
    where id in (
      select id from private.mail_outbox where kind = 'subscriber' and status = 'pending' and next_attempt_at <= now()
      order by created_at limit 10 for update skip locked)
    returning id, recipient, lead_id)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'recipient',recipient,'leadId',lead_id)),'[]'::jsonb)
    into result from claimed;
  return result;
end;
$$;

-- Written by the reconcile worker while it holds the checkout lease, before billing_apply_snapshot.
create function public.billing_record_subscription_terms(p_id uuid, p_token uuid, p_cancel_at_period_end boolean,
  p_next_billing_at timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.billing_checkouts
    set cancel_at_period_end = coalesce(p_cancel_at_period_end, false), next_billing_at = p_next_billing_at
    where id = p_id and reconcile_token = p_token and reconcile_until > now();
  if not found then raise sqlstate 'PT409' using message = 'Stale billing reconciliation.'; end if;
end;
$$;

-- The paid subscriptions of one confirmed account, one row per profile (the checkout that grants Pro now).
-- Scoped to the payer (billing_checkouts.user_id), the same account the reminders go to, so a profile that
-- changed owner never lets the new owner cancel the payer's subscription.
create function public.billing_account_subscriptions(p_account_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to a verified account.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'profileId', s.profile_id, 'handle', s.handle, 'checkoutId', s.checkout_id, 'subscriptionId', s.subscription_id,
      'customerId', s.customer_id, 'product', s.product_key, 'amountCents', s.amount_cents,
      'subscriptionStatus', s.subscription_status, 'cancelAtPeriodEnd', s.cancel_at_period_end,
      'validUntil', s.valid_until, 'nextBillingAt', s.next_billing_at) order by s.handle)
    from (
      select distinct on (c.profile_id) c.profile_id, p.handle, c.id as checkout_id, c.provider_subscription_id as subscription_id,
        c.customer_id, c.product_key, c.amount_cents, c.subscription_status, c.cancel_at_period_end, c.next_billing_at,
        (select max(bp.ends_at) from public.billing_payments bp where bp.checkout_id = c.id and bp.paid) as valid_until
      from public.billing_checkouts c
      join public.profiles p on p.id = c.profile_id
      where c.user_id = p_account_id and c.status = 'paid' and c.provider_subscription_id is not null
        and c.environment = (select billing_environment from private.runtime_config where id)
        and c.subscription_status in ('active','past_due','failed')
        and exists (select 1 from public.billing_payments bp where bp.checkout_id = c.id and bp.paid and bp.ends_at > now())
      order by c.profile_id, (select max(bp.ends_at) from public.billing_payments bp where bp.checkout_id = c.id and bp.paid) desc nulls last
    ) s), '[]'::jsonb);
end;
$$;

-- Called by the cancel route right after the provider confirms, so a reminder cannot go out while the
-- reconcile that would store the flag is still waiting for the checkout lease.
create function public.billing_mark_cancel_requested(p_checkout uuid, p_account_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.billing_checkouts set cancel_at_period_end = true
    where id = p_checkout and user_id = p_account_id and status = 'paid';
  if not found then raise sqlstate 'PT409' using message = 'This subscription is not active.'; end if;
end;
$$;

-- Queues one reminder per annual subscription whose renewal falls inside the next p_lead_days days.
-- Safe to run repeatedly: a checkout already queued for that renewal date (within two days) is skipped.
create function public.queue_renewal_reminders(p_lead_days integer default 7) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare queued integer;
begin
  if p_lead_days is null or p_lead_days < 1 or p_lead_days > 30 then
    raise sqlstate 'PT400' using message = 'Choose a reminder lead time between 1 and 30 days.';
  end if;
  with due as (
    select c.id, c.profile_id, c.next_billing_at, u.email
    from public.billing_checkouts c
    join auth.users u on u.id = c.user_id and u.email_confirmed_at is not null
    where c.status = 'paid' and c.provider_subscription_id is not null
      and c.environment = (select billing_environment from private.runtime_config where id)
      and c.product_key in ('proAnnual','proAnnualEarly')
      and c.subscription_status = 'active' and not c.cancel_at_period_end
      and c.next_billing_at > now() and c.next_billing_at <= now() + make_interval(days => p_lead_days)
      and not exists (select 1 from private.mail_outbox m where m.kind = 'renewal_reminder' and m.checkout_id = c.id
        and abs(extract(epoch from (m.renews_at - c.next_billing_at))) < 172800)
  ), inserted as (
    insert into private.mail_outbox(kind, profile_id, checkout_id, recipient, renews_at)
      select 'renewal_reminder', due.profile_id, due.id, due.email, due.next_billing_at from due
      on conflict do nothing returning 1)
  select count(*) into queued from inserted;
  return jsonb_build_object('queued', queued);
end;
$$;

-- Claims up to 10 due reminders. A reminder whose subscription was cancelled, whose renewal date moved on or
-- has passed is skipped instead of sent. A claim older than 15 minutes (a crashed worker) can be taken again;
-- the sender's idempotency key is the row id, so the provider does not send it twice.
create function public.claim_renewal_reminders() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  update private.mail_outbox m set status = 'skipped', last_error = 'No renewal is due.'
    where m.kind = 'renewal_reminder' and (m.status = 'pending' or (m.status = 'sending' and m.claimed_at < now() - interval '15 minutes'))
      and not exists (select 1 from public.billing_checkouts c where c.id = m.checkout_id
        and c.status = 'paid' and c.subscription_status = 'active' and not c.cancel_at_period_end
        and c.next_billing_at > now() and abs(extract(epoch from (m.renews_at - c.next_billing_at))) < 172800);
  with claimed as (
    update private.mail_outbox set status = 'sending', claimed_at = now()
    where id in (
      select id from private.mail_outbox where kind = 'renewal_reminder'
        and ((status = 'pending' and next_attempt_at <= now()) or (status = 'sending' and claimed_at < now() - interval '15 minutes'))
      order by created_at limit 10 for update skip locked)
    returning id, recipient, renews_at, checkout_id)
  select coalesce(jsonb_agg(jsonb_build_object('id', cl.id, 'recipient', cl.recipient, 'renewsAt', cl.renews_at,
      'product', c.product_key, 'amountCents', c.amount_cents)), '[]'::jsonb)
    into result from claimed cl join public.billing_checkouts c on c.id = cl.checkout_id;
  return result;
end;
$$;

revoke all on function public.claim_mail_notices() from public, anon, authenticated;
revoke all on function public.billing_record_subscription_terms(uuid,uuid,boolean,timestamptz) from public, anon, authenticated;
revoke all on function public.billing_account_subscriptions(uuid) from public, anon, authenticated;
revoke all on function public.billing_mark_cancel_requested(uuid,uuid) from public, anon, authenticated;
revoke all on function public.queue_renewal_reminders(integer) from public, anon, authenticated;
revoke all on function public.claim_renewal_reminders() from public, anon, authenticated;
grant execute on function public.claim_mail_notices() to service_role;
grant execute on function public.billing_record_subscription_terms(uuid,uuid,boolean,timestamptz) to service_role;
grant execute on function public.billing_account_subscriptions(uuid) to service_role;
grant execute on function public.billing_mark_cancel_requested(uuid,uuid) to service_role;
grant execute on function public.queue_renewal_reminders(integer) to service_role;
grant execute on function public.claim_renewal_reminders() to service_role;
