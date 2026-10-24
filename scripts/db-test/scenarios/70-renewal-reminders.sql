-- 20261025000200: renewal reminders, subscription terms and the account subscription list.
\ir ../lib/billing-helpers.sql

-- A paid checkout for a fresh user; terms are written under the checkout lease, as the reconcile worker does.
create function dbtest.paid(label text, product text, cancel boolean, next_in interval) returns table(uid uuid, pid uuid, cid uuid)
language plpgsql as $$
declare token uuid := gen_random_uuid(); r jsonb;
begin
  uid := dbtest.mkuser(label); pid := dbtest.mkprofile(uid, label);
  r := dbtest.prepare(uid, pid, product);
  cid := (r->'checkout'->>'id')::uuid;
  perform public.billing_attach_checkout(cid, 'sess_' || label, 'https://pay.example/' || label);
  perform public.billing_lock_checkout(cid, token);
  perform public.billing_record_subscription_terms(cid, token, cancel, now() + next_in);
  perform public.billing_apply_snapshot(cid, token, dbtest.snapshot('sess_' || label, 'pay_' || label));
  return next;
end $$;

select dbtest.reset();
delete from private.mail_outbox where kind = 'renewal_reminder';

-- (i) terms need the lease; the account list shows the paid subscription only to its owner -------------------------
do $$
declare r record; l jsonb; token uuid := gen_random_uuid(); other uuid;
begin
  select * into r from dbtest.paid('r1', 'proAnnual', false, interval '30 days');
  l := public.billing_account_subscriptions(r.uid);
  perform dbtest.assert(jsonb_array_length(l) = 1, 'one subscription listed');
  perform dbtest.assert(l->0->>'handle' = 'dbtest-r1' and l->0->>'product' = 'proAnnual' and (l->0->>'cancelAtPeriodEnd')::boolean = false,
    'row carries handle, product and the cancel flag');
  perform dbtest.assert(l->0->>'subscriptionId' = 'sub_sess_r1' and l->0->>'checkoutId' = r.cid::text, 'row carries server-side ids');
  perform dbtest.assert((l->0->>'validUntil') is not null and (l->0->>'nextBillingAt') is not null, 'row carries dates');
  other := dbtest.mkuser('r1-other');
  perform dbtest.assert(public.billing_account_subscriptions(other) = '[]'::jsonb, 'another account sees nothing');
  perform dbtest.assert(dbtest.fails('select public.billing_account_subscriptions(' || quote_literal(dbtest.mkuser('r1-unconfirmed', false)) || '::uuid)') like 'PT403|%',
    'an unconfirmed account is refused');
  perform dbtest.assert(dbtest.fails('select public.billing_record_subscription_terms(' || quote_literal(r.cid) || '::uuid, gen_random_uuid(), true, now())') like 'PT409|%',
    'terms without the lease are refused');
  perform public.billing_lock_checkout(r.cid, token);
  perform public.billing_record_subscription_terms(r.cid, token, true, now() + interval '30 days');
  perform dbtest.assert((select cancel_at_period_end from public.billing_checkouts where id = r.cid), 'the cancel flag is stored');
  perform public.billing_apply_snapshot(r.cid, token, dbtest.snapshot('sess_r1', 'pay_r1'));
  perform dbtest.assert(public.billing_account_state(r.uid, r.pid)->>'plan' = 'pro', 'cancel at period end keeps Pro until the paid period ends');
  perform dbtest.assert((public.billing_account_subscriptions(r.uid)->0->>'cancelAtPeriodEnd')::boolean, 'the list shows the pending cancellation');
end $$;

-- (ii) queueing: annual and in the window only, once per renewal ----------------------------------------------------
select dbtest.reset();
delete from private.mail_outbox where kind = 'renewal_reminder';
do $$
declare soon record; far record; monthly record; cancelled record; q jsonb; n integer;
begin
  select * into soon from dbtest.paid('q1', 'proAnnual', false, interval '5 days');
  select * into far from dbtest.paid('q2', 'proAnnualEarly', false, interval '30 days');
  select * into monthly from dbtest.paid('q3', 'proMonthly', false, interval '3 days');
  select * into cancelled from dbtest.paid('q4', 'proAnnual', true, interval '5 days');
  perform dbtest.assert(dbtest.fails('select public.queue_renewal_reminders(0)') like 'PT400|%', 'lead time is bounded');
  q := public.queue_renewal_reminders();
  perform dbtest.assert((q->>'queued')::int = 1, 'only the annual plan renewing within 7 days is queued (got ' || q::text || ')');
  select count(*) into n from private.mail_outbox where kind = 'renewal_reminder' and checkout_id = soon.cid and recipient = 'q1@dbtest.invalid' and status = 'pending';
  perform dbtest.assert(n = 1, 'the reminder goes to the account email');
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 0, 'running the job again queues nothing');
  update public.billing_checkouts set next_billing_at = next_billing_at + interval '10 minutes' where id = soon.cid;
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 0, 'a renewal date that shifts by minutes does not queue a second reminder');
  update public.billing_checkouts set next_billing_at = now() + interval '6 days' where id = far.cid;
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 1, 'a subscription entering the window is queued on a later run');
  update public.billing_checkouts set next_billing_at = now() + interval '2 days' where id = monthly.cid;
  perform dbtest.assert((public.queue_renewal_reminders(30)->>'queued')::int = 0, 'monthly and cancelled plans are never queued');
end $$;

-- (iii) claiming, completing, and not re-sending ----------------------------------------------------------------------
do $$
declare c jsonb; id1 uuid;
begin
  perform dbtest.assert(jsonb_array_length(public.claim_mail_notices()) = 0, 'subscriber claim ignores reminders');
  c := public.claim_renewal_reminders();
  perform dbtest.assert(jsonb_array_length(c) = 2, 'both due reminders are claimed (got ' || c::text || ')');
  perform dbtest.assert(c->0->>'product' in ('proAnnual','proAnnualEarly') and (c->0->>'amountCents')::int in (4800, 3600), 'claim carries plan and amount');
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 0, 'a claimed reminder is not claimed again');
  id1 := (c->0->>'id')::uuid;
  perform public.complete_mail_notice(id1, 'resend_1', null);
  perform dbtest.assert((select status from private.mail_outbox where id = id1) = 'sent', 'completion records the sent state');
  perform public.complete_mail_notice((c->1->>'id')::uuid, null, 'provider down');
  perform dbtest.assert((select status from private.mail_outbox where id = (c->1->>'id')::uuid) = 'pending', 'a failed send goes back to pending');
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 0, 'a failed send waits for its retry time');
  update private.mail_outbox set next_attempt_at = now() where id = (c->1->>'id')::uuid;
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 1, 'and is claimed again once due');
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 0, 'sent and retried reminders are never re-queued');
  -- A worker that died mid-send: its claim is recovered after 15 minutes.
  update private.mail_outbox set claimed_at = now() - interval '20 minutes' where id = (c->1->>'id')::uuid and status = 'sending';
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 1, 'a stale claim is recovered');
end $$;

-- (iv) a reminder is dropped when the customer cancels, or the renewal already happened -----------------------------------
select dbtest.reset();
delete from private.mail_outbox where kind = 'renewal_reminder';
do $$
declare a record; b record; token uuid := gen_random_uuid();
begin
  select * into a from dbtest.paid('c1', 'proAnnual', false, interval '4 days');
  select * into b from dbtest.paid('c2', 'proAnnual', false, interval '4 days');
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 2, 'two reminders queued');
  perform public.billing_lock_checkout(a.cid, token);
  perform public.billing_record_subscription_terms(a.cid, token, true, now() + interval '4 days');
  perform public.billing_apply_snapshot(a.cid, token, dbtest.snapshot('sess_c1', 'pay_c1'));
  update public.billing_checkouts set next_billing_at = now() + interval '365 days' where id = b.cid;
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 0, 'cancelled and already-renewed reminders are not sent');
  perform dbtest.assert((select count(*) from private.mail_outbox where kind = 'renewal_reminder' and status = 'skipped') = 2, 'both are recorded as skipped');
end $$;

-- (iv-b) a missing provider date is storable; the payer, not the profile owner, manages the subscription -----------------
select dbtest.reset();
delete from private.mail_outbox where kind = 'renewal_reminder';
do $$
declare r record; token uuid := gen_random_uuid(); heir uuid; l jsonb;
begin
  select * into r from dbtest.paid('t1', 'proAnnual', false, interval '4 days');
  perform public.billing_lock_checkout(r.cid, token);
  perform public.billing_record_subscription_terms(r.cid, token, false);
  perform dbtest.assert((select next_billing_at is null and not cancel_at_period_end from public.billing_checkouts where id = r.cid), 'terms accept a missing next billing date');
  perform public.billing_record_subscription_terms(r.cid, token, false, null);
  update public.billing_checkouts set next_billing_at = now() + interval '4 days' where id = r.cid;
  perform public.billing_apply_snapshot(r.cid, token, dbtest.snapshot('sess_t1', 'pay_t1'));
  -- The page changes hands: only the payer lists, and can cancel, the subscription; reminders go to the same payer.
  heir := dbtest.mkuser('t1-heir');
  update public.profiles set owner_user_id = heir where id = r.pid;
  perform dbtest.assert(jsonb_array_length(public.billing_account_subscriptions(r.uid)) = 1, 'the payer still manages the subscription');
  perform dbtest.assert(public.billing_account_subscriptions(heir) = '[]'::jsonb, 'the new page owner cannot see or cancel it');
  perform dbtest.assert((public.queue_renewal_reminders()->>'queued')::int = 1, 'a reminder is queued');
  perform dbtest.assert((select recipient from private.mail_outbox where checkout_id = r.cid) = 't1@dbtest.invalid', 'and goes to the payer');
  -- The cancel path flags the checkout directly; a pending reminder is then skipped.
  perform dbtest.assert(dbtest.fails('select public.billing_mark_cancel_requested(' || quote_literal(r.cid) || '::uuid, ' || quote_literal(heir) || '::uuid)') like 'PT409|%',
    'another account cannot flag the checkout');
  perform public.billing_mark_cancel_requested(r.cid, r.uid);
  perform dbtest.assert((select cancel_at_period_end from public.billing_checkouts where id = r.cid), 'the cancel flag is set at once');
  perform dbtest.assert(jsonb_array_length(public.claim_renewal_reminders()) = 0, 'no reminder goes out after a cancel');
  perform dbtest.assert((select status from private.mail_outbox where checkout_id = r.cid) = 'skipped', 'the pending reminder is skipped');
  perform dbtest.assert(public.billing_account_state(heir, r.pid)->>'plan' = 'pro', 'Pro continues for the page');
end $$;

-- (v) privileges -------------------------------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array['public.billing_record_subscription_terms(uuid,uuid,boolean,timestamptz)', 'public.billing_account_subscriptions(uuid)',
    'public.billing_mark_cancel_requested(uuid,uuid)', 'public.queue_renewal_reminders(integer)', 'public.claim_renewal_reminders()', 'public.claim_mail_notices()'] loop
    perform dbtest.assert(not has_function_privilege('anon', f, 'execute') and not has_function_privilege('authenticated', f, 'execute'), f || ' is not public');
    perform dbtest.assert(has_function_privilege('service_role', f, 'execute'), f || ' is service-only');
  end loop;
end $$;

select dbtest.reset();
delete from private.mail_outbox where kind = 'renewal_reminder';
drop schema dbtest cascade;
