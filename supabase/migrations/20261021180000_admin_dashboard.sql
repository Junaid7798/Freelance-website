create or replace function public.admin_gift_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  with pages as (
    select p.id, p.handle, coalesce(nullif(p.draft->>'displayName', ''), p.handle) as display_name,
      p.revision, p.created_at, p.updated_at, pp.published_at, u.email as owner,
      case when jsonb_typeof(p.draft->'blocks') = 'array' then jsonb_array_length(p.draft->'blocks') else 0 end as blocks,
      case when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) then 'pro' else 'free' end as plan,
      case when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) and e.source = 'dodo' then 'paid'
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
      'analyticsEnabled', analytics_enabled
    ) from private.runtime_config where id), '{"billingEnvironment":"unset","quotaEnforcement":false,"analyticsEnabled":false}'::jsonb),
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
