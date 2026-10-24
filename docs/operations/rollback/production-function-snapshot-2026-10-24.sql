-- Production (project mvtrkjbrpouciqwrxost) function definitions captured read-only on 2026-10-24,
-- before the nine pending migrations. Definitions and grants only; no row data.
-- Source: pg_get_functiondef + proacl. To roll a function back, run its block, then restore the grants listed above it.
--
-- Row counts at capture time: profiles 2, published_profiles 2, profile_leads 0, billing_checkouts 2,
-- billing_payments 0, founder_slots 100, profile_entitlements 1.
--
-- Grants at capture time (proacl):
--   private.* functions below: postgres only.
--   public.admin_gift_overview, public.billing_* (all): postgres + service_role.
--   public.capture_profile_lead, public.ingest_traffic_event: postgres, service_role, anon, authenticated.
--   public.rls_auto_enable: PUBLIC, postgres, anon, authenticated, service_role (event trigger function).
-- Restore for the lock-down migration (…24000100): grant execute on function public.capture_profile_lead(text,text),
--   public.ingest_traffic_event(text,text,text,text,text,text,text) to anon, authenticated;
--   grant execute on function public.rls_auto_enable() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION private.check_paid_fields(p_profile jsonb, p_previous jsonb)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$ declare previous_schedules jsonb := private.profile_schedules(p_previous); next_schedules jsonb := private.profile_schedules(p_profile); begin if private.paid_config_values(p_profile) is distinct from private.paid_config_values(p_previous) then raise sqlstate 'PT403' using message = 'Upgrade this profile to change tracking pixels or custom SEO.'; end if; if exists (select 1 from jsonb_each(next_schedules) s where previous_schedules -> s.key is distinct from s.value) or exists (select 1 from jsonb_each(previous_schedules) s where exists (select 1 from jsonb_array_elements(p_profile -> 'blocks') b where b ->> 'id' = s.key) and next_schedules -> s.key is distinct from s.value) then raise sqlstate 'PT403' using message = 'Upgrade this profile to add or change scheduled visibility. Existing schedules remain protected.'; end if; if coalesce(p_profile ->> 'importedFrom','') is distinct from coalesce(p_previous ->> 'importedFrom','') then raise sqlstate 'PT403' using message = 'Linktree import is included with Pro.'; end if; end $function$;

CREATE OR REPLACE FUNCTION private.check_profile_quota(p_id uuid, p_profile jsonb, p_previous jsonb, p_publish boolean, p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare link_count integer; previous_links integer; newsletter_count integer; previous_newsletters integer;
begin
  if not (select quota_enforcement from private.runtime_config where id)
    or private.profile_document(p_id, '{}'::jsonb) ->> 'planStatus' = 'pro' then return; end if;
  perform private.check_paid_fields(p_profile,p_previous);
  link_count := private.block_count(p_profile, array['link','bento_card']);
  previous_links := private.block_count(p_previous, array['link','bento_card']);
  newsletter_count := private.block_count(p_profile, array['lead_capture']);
  previous_newsletters := private.block_count(p_previous, array['lead_capture']);
  if link_count > greatest(15, previous_links) then
    raise sqlstate 'PT403' using message = 'Free profiles support up to 15 destination links. Upgrade this profile to add more.';
  end if;
  if newsletter_count > greatest(1, previous_newsletters) then
    raise sqlstate 'PT403' using message = 'Free profiles support one newsletter block. Upgrade this profile to add more.';
  end if;
  if p_user_id is not null and p_publish
    and not exists (select 1 from public.published_profiles where profile_id = p_id)
    and exists (select 1 from public.profiles p join public.published_profiles pp on pp.profile_id = p.id
      where p.owner_user_id = p_user_id and p.id <> p_id and not pp.legacy_grandfathered
      and private.profile_document(p.id, '{}'::jsonb) ->> 'planStatus' = 'free') then
    raise sqlstate 'PT403' using message = 'Your account already has a published Free profile. Upgrade this profile to publish it.';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION private.normalized_handle(p_handle text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.profile_document(p_profile_id uuid, p_document jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p_document || jsonb_build_object(
    'planStatus', case when exists (
      select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
        and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
    ) then 'pro' else 'free' end,
    'planGrant', case
      when exists (
        select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
          and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
          and e.source = 'dodo') then 'paid'
      when exists (
        select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
          and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
      ) then 'gift' else 'free' end,
    'isVerified', false);
$function$;

CREATE OR REPLACE FUNCTION private.save_profile(p_profile jsonb, p_publish boolean, p_revision integer, p_user_id uuid, p_owner_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare clean jsonb := private.clean_profile(p_profile); previous public.profiles%rowtype;
  target public.profiles%rowtype; v_profile_id uuid; publication jsonb; next_revision integer;
begin
  if p_revision is null or p_revision < 0 or p_publish is null then
    raise sqlstate 'PT400' using message = 'A valid save revision and publish flag are required.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(p_user_id::text, p_owner_hash), 0));
  if p_user_id is null then perform private.assert_legacy_owner(p_owner_hash); end if;
  select * into target from public.profiles where handle = clean ->> 'username' for update;
  if target.id is not null and not (coalesce(target.owner_user_id = p_user_id, false)
    or coalesce(target.legacy_owner_hash = p_owner_hash, false)) then
    raise sqlstate 'PT403' using message = 'This handle belongs to another creator. Choose a different handle.';
  end if;
  if target.id is not null and target.payload_id <> clean ->> 'id' then
    raise sqlstate 'PT409' using message = 'This handle already has a page. Open that profile or choose another handle.';
  end if;
  select * into previous from public.profiles where payload_id = clean ->> 'id'
    and (owner_user_id = p_user_id or legacy_owner_hash = p_owner_hash) for update;
  if p_user_id is null and previous.id is null then
    raise sqlstate 'PT401' using message = 'Sign in to create a new profile. Existing browser profiles remain editable.';
  end if;
  if (previous.id is null and p_revision <> 0) or
    (previous.id is not null and previous.revision <> p_revision) then
    raise sqlstate 'PT409' using message = 'This profile changed in another tab. Reload before saving again.';
  end if;
  v_profile_id := coalesce(previous.id, gen_random_uuid());
  if (select quota_enforcement from private.runtime_config where id)
    and private.profile_document(v_profile_id, '{}'::jsonb) ->> 'planStatus' is distinct from 'pro' then
    clean := private.keep_saved_paid_fields(clean, previous.draft);
  end if;
  perform private.check_profile_quota(v_profile_id, clean, previous.draft, p_publish, p_user_id);
  perform private.assert_profile_assets(clean, p_user_id, p_owner_hash);
  next_revision := coalesce(previous.revision, 0) + 1;
  insert into public.profiles(id,payload_id,handle,owner_user_id,legacy_owner_hash,draft,revision)
    values(v_profile_id,clean ->> 'id',clean ->> 'username',p_user_id,p_owner_hash,clean,next_revision)
    on conflict(id) do update set handle = excluded.handle,draft = excluded.draft,
      revision = excluded.revision,updated_at = now();
  update public.profile_assets set profile_id = v_profile_id
    where id in (select private.profile_asset_ids(clean)) and public.profile_assets.profile_id is null;
  select document into publication from public.published_profiles where profile_id = v_profile_id;
  if p_publish then publication := clean;
  elsif publication is not null then
    publication := publication || jsonb_build_object('username', clean ->> 'username');
  end if;
  if publication is not null then
    insert into public.published_profiles(profile_id,handle,document)
      values(v_profile_id,clean ->> 'username',publication)
      on conflict(profile_id) do update set handle = excluded.handle,document = excluded.document,
        published_at = case when p_publish then now() else public.published_profiles.published_at end;
    delete from public.published_profile_assets where profile_id = v_profile_id;
    insert into public.published_profile_assets(profile_id,asset_id)
      select v_profile_id, a.id from public.profile_assets a
      where a.id in (select private.profile_asset_ids(publication));
  end if;
  return jsonb_build_object('profile',private.profile_document(v_profile_id,clean),'revision',next_revision,
    'published',publication is not null,'isPublishedVersion',publication is not null and publication = clean,'canEdit',true);
exception when unique_violation then
  raise sqlstate 'PT409' using message = 'This handle or profile is already in use. Reload and choose another handle.';
end;
$function$;

-- public.admin_gift_overview: the long admin overview query. The live definition matches the one in
-- supabase/migrations before 20261023000100 (checked by reading it on capture day); the trial migration only
-- adds fields to it. Re-capture with pg_get_functiondef if an exact copy is needed before running that migration.

CREATE OR REPLACE FUNCTION public.billing_account_state(p_account_id uuid, p_profile_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare entitlement public.profile_entitlements%rowtype; checkout public.billing_checkouts%rowtype;
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) or not exists (select 1 from public.profiles where id = p_profile_id and owner_user_id = p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to a verified account.';
  end if;
  select * into entitlement from public.profile_entitlements where profile_id = p_profile_id;
  select * into checkout from public.billing_checkouts where profile_id = p_profile_id and environment = (select billing_environment from private.runtime_config where id) order by created_at desc limit 1;
  return jsonb_build_object('profileId',p_profile_id,'plan',case when entitlement.tier = 'pro' and entitlement.status = 'active' and (entitlement.ends_at is null or entitlement.ends_at > now()) then 'pro' else 'free' end, 'validUntil',entitlement.ends_at,'checkoutStatus',checkout.status,'customer',checkout.customer_id, 'billingEnvironment',(select billing_environment from private.runtime_config where id), 'founderRemaining',( select count(*)::integer from public.founder_slots fs where fs.user_id is null or ( fs.claimed_at is null and exists ( select 1 from public.billing_checkouts c where c.id = fs.checkout_id and c.product_key = 'founderLifetime' and c.status in ('creating','ready') and c.created_at <= now() - interval '60 minutes' and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid) ) ) ));
end;
$function$;

CREATE OR REPLACE FUNCTION public.billing_apply_snapshot(p_id uuid, p_token uuid, p_snapshot jsonb, p_event_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare entry public.billing_checkouts%rowtype; receipt jsonb; existing_checkout uuid; chosen_id uuid; chosen public.billing_checkouts%rowtype; valid_until timestamptz; begin select * into entry from public.billing_checkouts where id = p_id and reconcile_token = p_token and reconcile_until > now() for update; if entry.id is null then raise sqlstate 'PT409' using message = 'Stale billing reconciliation.'; end if; if not exists (select 1 from private.runtime_config where id and billing_environment = entry.environment) then raise sqlstate 'PT503' using message = 'Billing environment mismatch.'; end if; if p_event_id is not null and not exists (select 1 from public.billing_events where event_id = p_event_id and lease_token = p_token and lease_until > now() and status in ('pending','retry')) then raise sqlstate 'PT409' using message = 'Stale billing event lease.'; end if; for receipt in select value from jsonb_array_elements(p_snapshot->'payments') loop select checkout_id into existing_checkout from public.billing_payments where payment_id = receipt->>'paymentId'; if existing_checkout is not null and existing_checkout <> entry.id then raise sqlstate 'PT409' using message = 'Provider payment checkout conflict.'; end if; insert into public.billing_payments(payment_id,checkout_id,paid,starts_at,ends_at) values (receipt->>'paymentId',entry.id,(receipt->>'paid')::boolean,(receipt->>'validFrom')::timestamptz,(receipt->>'validUntil')::timestamptz) on conflict (payment_id) do update set paid = excluded.paid, starts_at = excluded.starts_at, ends_at = excluded.ends_at, updated_at = now(); if entry.product_key = 'founderLifetime' and (receipt->>'settled')::boolean then update public.founder_slots set claimed_at = coalesce(claimed_at, now()) where checkout_id = entry.id; end if; end loop; update public.billing_checkouts set customer_id = coalesce(p_snapshot->>'customer',customer_id), provider_session_id = coalesce(provider_session_id,p_snapshot->>'session'), provider_subscription_id = coalesce(provider_subscription_id,p_snapshot->>'subscription'), subscription_status = coalesce(p_snapshot->>'subscriptionStatus',subscription_status), status = case when p_snapshot->>'subscriptionStatus' in ('cancelled','expired') then 'revoked' when exists (select 1 from public.billing_payments where checkout_id = entry.id and paid) then 'paid' when status = 'paid' then 'revoked' else status end, reconciled_at = now(), reconcile_until = null where id = entry.id; select c.id, p.ends_at into chosen_id, valid_until from public.billing_checkouts c join public.billing_payments p on p.checkout_id = c.id where c.profile_id = entry.profile_id and c.environment = entry.environment and p.paid and (p.starts_at is null or p.starts_at <= now()) and (p.ends_at is null or p.ends_at > now()) and (c.provider_subscription_id is null or c.subscription_status in ('active','past_due','failed')) order by p.ends_at desc nulls first limit 1; select * into chosen from public.billing_checkouts where id = chosen_id; insert into public.profile_entitlements(profile_id,tier,status,source,ends_at,provider_customer_id,provider_subscription_id) values (entry.profile_id,case when chosen.id is null then 'free' else 'pro' end, case when chosen.id is null then 'inactive' else 'active' end,'dodo',valid_until,chosen.customer_id,chosen.provider_subscription_id) on conflict (profile_id) do update set tier = excluded.tier,status = excluded.status,source = 'dodo', ends_at = excluded.ends_at,provider_customer_id = excluded.provider_customer_id, provider_subscription_id = excluded.provider_subscription_id,updated_at = now() where public.profile_entitlements.source = 'dodo' or public.profile_entitlements.status <> 'active' or public.profile_entitlements.ends_at <= now(); update public.billing_events set status = 'processed',processed_at = now(),lease_until = null,last_error = null where event_id = p_event_id and lease_token = p_token; return jsonb_build_object('applied',true); end $function$;

CREATE OR REPLACE FUNCTION public.billing_attach_checkout(p_id uuid, p_session text, p_url text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.billing_checkouts set provider_session_id = p_session, checkout_url = p_url, status = case when status = 'creating' then 'ready' else status end where id = p_id and (provider_session_id is null or provider_session_id = p_session);
  if not found then raise sqlstate 'PT409' using message = 'Checkout session conflict.'; end if;
  return jsonb_build_object('attached',true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.billing_find_checkout(p_id uuid DEFAULT NULL::uuid, p_session text DEFAULT NULL::text, p_subscription text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select to_jsonb(c) from public.billing_checkouts c where c.id = p_id or c.provider_session_id = p_session or c.provider_subscription_id = p_subscription limit 1 $function$;

CREATE OR REPLACE FUNCTION public.billing_prepare_checkout(p_account_id uuid, p_profile_id uuid, p_product text, p_request_key uuid, p_provider_product text, p_amount integer, p_environment text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare e public.billing_checkouts%rowtype; n int; s public.founder_slots%rowtype; begin if not exists(select 1 from auth.users u where u.id=p_account_id and u.email_confirmed_at is not null) then raise sqlstate 'PT403' using message = 'Confirm your email before checkout.'; end if; if not exists(select 1 from public.profiles p where p.id=p_profile_id and p.owner_user_id=p_account_id) then raise sqlstate 'PT403' using message = 'This profile does not belong to your account.'; end if; if not exists(select 1 from private.runtime_config c where c.id and c.billing_environment=p_environment) then raise sqlstate 'PT503' using message = 'Billing environment needs operator verification.'; end if; if p_amount <> public.billing_product_cents(p_product) then raise sqlstate 'PT400' using message = 'Invalid billing product.'; end if; perform pg_advisory_xact_lock(hashtextextended('flought.billing.checkout',0)); select * into e from public.billing_checkouts where user_id=p_account_id and request_key=p_request_key; if e.id is not null then if e.profile_id<>p_profile_id or e.product_key<>p_product or e.environment<>p_environment then raise sqlstate 'PT409' using message = 'This request key was already used for another checkout.'; end if; return jsonb_build_object('checkout',to_jsonb(e),'create',false); end if; select * into e from public.billing_checkouts where profile_id=p_profile_id and product_key=p_product and status in ('creating','ready','paid'); if e.id is not null then return jsonb_build_object('checkout',to_jsonb(e),'create',false); end if; if p_product='founderLifetime' then select * into s from public.founder_slots where user_id=p_account_id; if s.checkout_id is not null then if s.profile_id<>p_profile_id then raise sqlstate 'PT409' using message = 'Your founder allocation belongs to another profile. Choose the standard lifetime plan.'; end if; select * into e from public.billing_checkouts where id=s.checkout_id; return jsonb_build_object('checkout',to_jsonb(e),'create',false); end if; select slot into n from public.founder_slots where user_id is null order by slot limit 1 for update; if n is null then raise sqlstate 'PT409' using message = 'Founder allocation is full. Choose the standard lifetime plan.'; end if; end if; insert into public.billing_checkouts(user_id,profile_id,request_key,product_key,provider_product_id,amount_cents,environment) values (p_account_id,p_profile_id,p_request_key,p_product,p_provider_product,p_amount,p_environment) returning * into e; if n is not null then update public.founder_slots set user_id=p_account_id, profile_id=p_profile_id, checkout_id=e.id, reserved_at=now() where slot=n; end if; return jsonb_build_object('checkout',to_jsonb(e),'create',true); end $function$;

CREATE OR REPLACE FUNCTION public.billing_product_cents(p_product text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$ select case p_product when 'proMonthly' then 599 when 'proAnnual' then 4900 when 'founderLifetime' then 9900 when 'lifetime' then 19900 else -1 end $function$;

CREATE OR REPLACE FUNCTION public.billing_queue_health()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'deadEvents',(select count(*) from public.billing_events where status = 'dead'),
    'overdueEvents',(select count(*) from public.billing_events where status in ('pending','retry') and received_at < now() - interval '15 minutes'),
    'uncertainCheckouts',(select count(*) from public.billing_checkouts where status = 'creating' and created_at < now() - interval '15 minutes'),
    'unresolvedEvents',(select count(*) from public.billing_events where status in ('pending','retry') and last_error = 'checkout_unresolved'),
    'founderUnassigned',(
      select count(*) from public.billing_checkouts c
      where c.product_key = 'founderLifetime'
        and (c.status = 'paid' or exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid))
        and not exists (select 1 from public.founder_slots fs where fs.checkout_id = c.id)
    )
  );
$function$;

CREATE OR REPLACE FUNCTION public.billing_release_founder_reservations()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    update public.founder_slots set user_id = null, profile_id = null, checkout_id = null, reserved_at = null where slot = row.slot;
    update public.billing_checkouts set status = 'revoked' where id = row.checkout_id and status in ('creating','ready');
    released := released + 1;
  end loop;
  return jsonb_build_object('released', released);
end;
$function$;

CREATE OR REPLACE FUNCTION public.capture_profile_lead(p_handle text, p_email text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare profile public.profiles%rowtype; email_address text := lower(btrim(p_email));
  lead_id uuid; recipient text;
begin
  if email_address is null or length(email_address) > 254
    or email_address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise sqlstate 'PT400' using message = 'Enter a valid email address.';
  end if;
  select p.* into profile from public.profiles p
    join public.published_profiles pp on pp.profile_id = p.id
    where p.handle = private.normalized_handle(p_handle) for update of p;
  if profile.id is null then raise sqlstate 'PT404' using message = 'This preview is not collecting subscribers yet.'; end if;
  if exists (select 1 from public.profile_leads l where l.profile_id = profile.id and l.email = email_address) then return; end if;
  if (select quota_enforcement from private.runtime_config where id)
    and private.profile_document(profile.id, '{}'::jsonb) ->> 'planStatus' = 'free'
    and (select count(*) from public.profile_leads l where l.profile_id = profile.id) >= 25 then
    raise sqlstate 'PT403' using message = 'This Free profile has reached its subscriber limit.';
  end if;
  insert into public.profile_leads(profile_id, email) values (profile.id, email_address)
    on conflict(profile_id, email) do nothing returning id into lead_id;
  if lead_id is null or private.profile_document(profile.id, '{}'::jsonb) ->> 'planGrant' is distinct from 'paid' then return; end if;
  select u.email into recipient from auth.users u where u.id = profile.owner_user_id and u.email_confirmed_at is not null;
  if recipient is null then return; end if;
  insert into private.mail_outbox(profile_id, lead_id, recipient) values (profile.id, lead_id, recipient);
end;
$function$;

-- public.ingest_traffic_event and public.rls_auto_enable: only their grants change (migration …24000100).
-- Bodies are unchanged by any pending migration, so only the grant restore above is needed.
