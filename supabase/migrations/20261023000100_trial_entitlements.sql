-- 14-day Pro is a Flought entitlement, not a Dodo trial. The row is inserted after the quota check, so the first publish still uses Free limits.

alter table private.runtime_config add column trials_enabled boolean not null default false;

do $$
declare constraint_name text;
begin
  select con.conname into constraint_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public' and rel.relname = 'profile_entitlements' and con.contype = 'c'
    and pg_get_constraintdef(con.oid) like '%manual%';
  if constraint_name is not null then
    execute format('alter table public.profile_entitlements drop constraint %I', constraint_name);
  end if;
end $$;

alter table public.profile_entitlements add constraint profile_entitlements_source_check
  check (source in ('manual', 'dodo', 'legacy', 'trial'));

create or replace function private.profile_document(p_profile_id uuid, p_document jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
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
          and e.source = 'trial') then 'trial'
      when exists (
        select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
          and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
      ) then 'gift' else 'free' end,
    'isVerified', false);
$$;
revoke all on function private.profile_document(uuid, jsonb) from public, anon, authenticated;

create or replace function private.check_profile_quota(p_id uuid, p_profile jsonb, p_previous jsonb,
  p_publish boolean, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare link_count integer; previous_links integer; newsletter_count integer; previous_newsletters integer;
  link_floor integer := case when (select trials_enabled from private.runtime_config where id) then 7 else 15 end;
begin
  if not (select quota_enforcement from private.runtime_config where id)
    or private.profile_document(p_id, '{}'::jsonb) ->> 'planStatus' = 'pro' then return; end if;
  perform private.check_paid_fields(p_profile,p_previous);
  link_count := private.block_count(p_profile, array['link','bento_card']);
  previous_links := private.block_count(p_previous, array['link','bento_card']);
  newsletter_count := private.block_count(p_profile, array['lead_capture']);
  previous_newsletters := private.block_count(p_previous, array['lead_capture']);
  if link_count > greatest(link_floor, previous_links) then
    raise sqlstate 'PT403' using message = case when link_floor = 7
      then 'Free profiles support up to 7 destination links. Upgrade this profile to add more.'
      else 'Free profiles support up to 15 destination links. Upgrade this profile to add more.' end;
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
$$;
revoke all on function private.check_profile_quota(uuid,jsonb,jsonb,boolean,uuid)
  from public, anon, authenticated;

-- Quota checks the entitlement visible at the start of the statement. The first publish is still Free, and the trial applies only to later saves.
create or replace function private.save_profile(p_profile jsonb, p_publish boolean, p_revision integer,
  p_user_id uuid, p_owner_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare clean jsonb := private.clean_profile(p_profile); previous public.profiles%rowtype;
  target public.profiles%rowtype; v_profile_id uuid; publication jsonb; next_revision integer;
  first_publish boolean := false;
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
  first_publish := p_publish and publication is null;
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
  if first_publish and (select trials_enabled from private.runtime_config where id)
    and not exists (select 1 from public.profile_entitlements e where e.profile_id = v_profile_id) then
    insert into public.profile_entitlements(profile_id, tier, status, source, ends_at)
      values (v_profile_id, 'pro', 'active', 'trial', now() + interval '14 days');
  end if;
  return jsonb_build_object('profile',private.profile_document(v_profile_id,clean),'revision',next_revision,
    'published',publication is not null,'isPublishedVersion',publication is not null and publication = clean,'canEdit',true);
exception when unique_violation then
  raise sqlstate 'PT409' using message = 'This handle or profile is already in use. Reload and choose another handle.';
end;
$$;
revoke all on function private.save_profile(jsonb,boolean,integer,uuid,text) from public, anon, authenticated;

create or replace function public.capture_profile_lead(p_handle text, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare profile public.profiles%rowtype; email_address text := lower(btrim(p_email));
  lead_id uuid; recipient text; subscriber_cap integer;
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
  subscriber_cap := case when (select trials_enabled from private.runtime_config where id) then 5 else 25 end;
  if (select quota_enforcement from private.runtime_config where id)
    and private.profile_document(profile.id, '{}'::jsonb) ->> 'planStatus' = 'free'
    and (select count(*) from public.profile_leads l where l.profile_id = profile.id) >= subscriber_cap then
    raise sqlstate 'PT403' using message = case when subscriber_cap = 5
      then 'This page is not collecting more addresses.'
      else 'This Free profile has reached its subscriber limit.' end;
  end if;
  insert into public.profile_leads(profile_id, email) values (profile.id, email_address)
    on conflict(profile_id, email) do nothing returning id into lead_id;
  if lead_id is null or private.profile_document(profile.id, '{}'::jsonb) ->> 'planGrant' not in ('paid', 'trial') then return; end if;
  select u.email into recipient from auth.users u where u.id = profile.owner_user_id and u.email_confirmed_at is not null;
  if recipient is null then return; end if;
  insert into private.mail_outbox(profile_id, lead_id, recipient) values (profile.id, lead_id, recipient);
end;
$$;
revoke all on function public.capture_profile_lead(text, text) from public, anon, authenticated;
grant execute on function public.capture_profile_lead(text, text) to anon, authenticated, service_role;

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
        or public.profile_entitlements.ends_at <= now()
        or (public.profile_entitlements.source = 'trial' and excluded.status = 'active' and excluded.tier = 'pro');
  update public.billing_events set status = 'processed',processed_at = now(),lease_until = null,last_error = null
    where event_id = p_event_id and lease_token = p_token;
  return jsonb_build_object('applied',true);
end;
$$;
revoke all on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) from public, anon, authenticated;
grant execute on function public.billing_apply_snapshot(uuid,uuid,jsonb,text) to service_role;

create or replace function public.admin_gift_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with pages as (
    select p.id, p.handle, coalesce(nullif(p.draft->>'displayName', ''), p.handle) as display_name,
      p.revision, p.created_at, p.updated_at, pp.published_at, u.email as owner,
      case when jsonb_typeof(p.draft->'blocks') = 'array' then jsonb_array_length(p.draft->'blocks') else 0 end as blocks,
      case when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) then 'pro' else 'free' end as plan,
      case when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) and e.source = 'dodo' then 'paid'
        when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) and e.source = 'trial' then 'trial'
        when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) then 'gift' else 'free' end as plan_grant,
      e.source, e.ends_at,
      (select count(*) from public.profile_leads l where l.profile_id = p.id) as leads,
      (select count(*) from public.profile_assets a where a.profile_id = p.id) as assets,
      coalesce((select sum(t.views) from private.traffic_daily t where t.profile_id = p.id and t.block_id = '' and t.day >= current_date - 6), 0) as views7,
      coalesce((select sum(t.clicks) from private.traffic_daily t where t.profile_id = p.id and t.block_id = '' and t.day >= current_date - 6), 0) as clicks7
    from public.profiles p
    left join public.published_profiles pp on pp.profile_id = p.id
    left join public.profile_entitlements e on e.profile_id = p.id
    left join auth.users u on u.id = p.owner_user_id
  )
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'pages', (select count(*) from public.profiles),
      'published', (select count(*) from public.published_profiles),
      'pro', (select count(*) from pages where plan = 'pro'),
      'openCodes', (select count(*) from private.gift_codes where revoked_at is null and redeemed_count < max_redemptions),
      'accounts', (select count(*) from auth.users),
      'leads', (select count(*) from public.profile_leads),
      'assets', (select count(*) from public.profile_assets),
      'views7', (select coalesce(sum(views), 0) from private.traffic_daily where block_id = '' and day >= current_date - 6),
      'clicks7', (select coalesce(sum(clicks), 0) from private.traffic_daily where block_id = '' and day >= current_date - 6),
      'mailWaiting', (select count(*) from private.mail_outbox where status = 'pending'),
      'checkouts', (select count(*) from public.billing_checkouts),
      'founderClaimed', (select count(*) from public.founder_slots where claimed_at is not null),
      'domains', (select count(*) from private.custom_hostnames)
    ),
    'operations', coalesce((select jsonb_build_object(
      'billingEnvironment', coalesce(billing_environment, 'unset'),
      'quotaEnforcement', quota_enforcement,
      'analyticsEnabled', analytics_enabled,
      'trialsEnabled', trials_enabled
    ) from private.runtime_config where id), '{"billingEnvironment":"unset","quotaEnforcement":false,"analyticsEnabled":false,"trialsEnabled":false}'::jsonb),
    'accounts', coalesce((select jsonb_agg(jsonb_build_object(
      'email', email, 'confirmed', email_confirmed_at is not null, 'createdAt', created_at, 'lastSignInAt', last_sign_in_at,
      'pages', (select count(*) from public.profiles p where p.owner_user_id = users.id)
    ) order by created_at desc) from (select * from auth.users order by created_at desc limit 50) users), '[]'::jsonb),
    'codes', coalesce((select jsonb_agg(jsonb_build_object(
      'id', g.id, 'code', g.code, 'label', g.label, 'redeemed', g.redeemed_count, 'max', g.max_redemptions,
      'revoked', g.revoked_at is not null, 'createdAt', g.created_at,
      'redeemedBy', coalesce((select jsonb_agg(jsonb_build_object('handle', p.handle, 'at', r.redeemed_at) order by r.redeemed_at desc)
        from private.gift_redemptions r join public.profiles p on p.id = r.profile_id where r.code_id = g.id), '[]'::jsonb)
    ) order by g.created_at desc) from private.gift_codes g), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(jsonb_build_object(
      'id', id, 'handle', handle, 'displayName', display_name, 'published', published_at is not null, 'publishedAt', published_at,
      'plan', plan, 'grant', plan_grant, 'source', source, 'endsAt', ends_at, 'owner', owner, 'revision', revision,
      'createdAt', created_at, 'updatedAt', updated_at, 'blocks', blocks, 'leads', leads, 'assets', assets, 'views7', views7, 'clicks7', clicks7
    ) order by updated_at desc) from (select * from pages order by updated_at desc limit 50) recent), '[]'::jsonb),
    'leads', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'handle', handle, 'at', captured_at) order by captured_at desc)
      from (select l.email, p.handle, l.captured_at from public.profile_leads l join public.profiles p on p.id = l.profile_id order by l.captured_at desc limit 20) recent), '[]'::jsonb),
    'mail', coalesce((select jsonb_agg(jsonb_build_object(
      'handle', p.handle, 'status', m.status, 'attempts', m.attempts, 'error', left(m.last_error, 160), 'at', m.created_at
    ) order by m.created_at desc) from (select * from private.mail_outbox order by created_at desc limit 15) m
      left join public.profiles p on p.id = m.profile_id), '[]'::jsonb),
    'checkouts', coalesce((select jsonb_agg(jsonb_build_object(
      'handle', p.handle, 'product', c.product_key, 'amountCents', c.amount_cents, 'status', c.status,
      'environment', c.environment, 'at', c.created_at
    ) order by c.created_at desc) from (select * from public.billing_checkouts order by created_at desc limit 15) c
      left join public.profiles p on p.id = c.profile_id), '[]'::jsonb),
    'domains', coalesce((select jsonb_agg(jsonb_build_object(
      'hostname', h.hostname, 'handle', p.handle, 'hostnameStatus', h.hostname_status, 'sslStatus', h.ssl_status, 'updatedAt', h.updated_at
    ) order by h.updated_at desc) from private.custom_hostnames h left join public.profiles p on p.id = h.profile_id), '[]'::jsonb)
  );
$$;
revoke all on function public.admin_gift_overview() from public, anon, authenticated;
grant execute on function public.admin_gift_overview() to service_role;
