create table private.gift_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^FL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$'),
  label text not null check (char_length(label) between 1 and 80),
  duration_days integer not null default 365 check (duration_days = 365),
  max_redemptions integer not null check (max_redemptions between 1 and 20),
  redeemed_count integer not null default 0 check (redeemed_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (redeemed_count <= max_redemptions)
);
create table private.gift_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references private.gift_codes(id),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  user_id uuid not null,
  redeemed_at timestamptz not null default now(),
  ends_at timestamptz not null,
  unique (code_id, profile_id)
);
alter table private.gift_codes enable row level security;
alter table private.gift_redemptions enable row level security;
revoke all on private.gift_codes, private.gift_redemptions from public, anon, authenticated;

create function public.redeem_gift_code(p_code text, p_user_id uuid, p_handle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare gift private.gift_codes%rowtype; profile public.profiles%rowtype;
  current public.profile_entitlements%rowtype; normalized text; compact text; valid_until timestamptz;
begin
  if p_user_id is null then raise sqlstate 'PT401' using message = 'Sign in to redeem a gift code.'; end if;
  compact := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if compact !~ '^FL[A-HJ-NP-Z2-9]{8}$' then raise sqlstate 'PT400' using message = 'Enter the code as FL-XXXX-XXXX.'; end if;
  normalized := 'FL-' || substr(compact, 3, 4) || '-' || substr(compact, 7, 4);
  select * into gift from private.gift_codes where code = normalized for update;
  if gift.id is null or gift.revoked_at is not null then raise sqlstate 'PT400' using message = 'That code is not valid.'; end if;
  if gift.redeemed_count >= gift.max_redemptions then raise sqlstate 'PT400' using message = 'That code has already been used.'; end if;
  select * into profile from public.profiles where handle = lower(btrim(coalesce(p_handle, ''))) and owner_user_id = p_user_id for update;
  if profile.id is null then raise sqlstate 'PT404' using message = 'Save this page to your account, then redeem the code here.'; end if;
  if exists (select 1 from private.gift_redemptions where code_id = gift.id and profile_id = profile.id) then
    raise sqlstate 'PT400' using message = 'This page already used that code.';
  end if;
  select * into current from public.profile_entitlements where profile_id = profile.id for update;
  if current.status = 'active' and current.tier = 'pro' and current.ends_at is null then
    raise sqlstate 'PT400' using message = 'This page already has Pro with no end date.';
  end if;
  if current.source = 'dodo' and current.status = 'active' and current.ends_at > now() then
    raise sqlstate 'PT400' using message = 'This page already has a paid subscription.';
  end if;
  valid_until := greatest(coalesce(current.ends_at, now()), now()) + make_interval(days => gift.duration_days);
  insert into public.profile_entitlements(profile_id, tier, status, source, ends_at, provider_customer_id, provider_subscription_id)
    values (profile.id, 'pro', 'active', 'manual', valid_until, null, null)
    on conflict (profile_id) do update set tier = 'pro', status = 'active', source = 'manual', ends_at = excluded.ends_at,
      provider_customer_id = null, provider_subscription_id = null, updated_at = now();
  insert into private.gift_redemptions(code_id, profile_id, user_id, ends_at) values (gift.id, profile.id, p_user_id, valid_until);
  update private.gift_codes set redeemed_count = redeemed_count + 1 where id = gift.id;
  return jsonb_build_object('handle', profile.handle, 'plan', 'pro', 'validUntil', valid_until);
end;
$$;

create function public.admin_create_gift_codes(p_label text, p_max_redemptions integer, p_codes text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare clean text := btrim(p_label); code text;
begin
  if clean is null or char_length(clean) < 1 or char_length(clean) > 80 then raise sqlstate 'PT400' using message = 'Name this batch in 80 characters or fewer.'; end if;
  if p_max_redemptions is null or p_max_redemptions < 1 or p_max_redemptions > 20 then raise sqlstate 'PT400' using message = 'Each code can be used between 1 and 20 times.'; end if;
  if p_codes is null or cardinality(p_codes) < 1 or cardinality(p_codes) > 20 then raise sqlstate 'PT400' using message = 'Create between 1 and 20 codes at a time.'; end if;
  foreach code in array p_codes loop
    if code !~ '^FL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$' then raise sqlstate 'PT400' using message = 'A code was not in the expected form.'; end if;
    insert into private.gift_codes(code, label, max_redemptions) values (code, clean, p_max_redemptions);
  end loop;
  return jsonb_build_object('codes', to_jsonb(p_codes));
exception when unique_violation then raise sqlstate 'PT409' using message = 'A code collided. Create the batch again.';
end;
$$;

create function public.admin_revoke_gift_code(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare gift private.gift_codes%rowtype;
begin
  update private.gift_codes set revoked_at = coalesce(revoked_at, now()) where id = p_id returning * into gift;
  if gift.id is null then raise sqlstate 'PT404' using message = 'That code no longer exists.'; end if;
  return jsonb_build_object('id', gift.id, 'revoked', gift.revoked_at is not null);
end;
$$;

create function public.admin_end_gifted_plan(p_profile_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare found uuid; handle text;
begin
  update public.profile_entitlements set status = 'inactive', ends_at = now(), updated_at = now()
    where profile_id = p_profile_id and source = 'manual' and status = 'active'
    returning profile_id into found;
  if found is null then raise sqlstate 'PT400' using message = 'Only an active gifted Pro plan can be ended here.'; end if;
  select p.handle into handle from public.profiles p where p.id = found;
  return jsonb_build_object('handle', handle, 'plan', 'free');
end;
$$;

create function public.admin_gift_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'pages', (select count(*) from public.profiles),
      'published', (select count(*) from public.published_profiles),
      'pro', (select count(*) from public.profile_entitlements where tier = 'pro' and status = 'active' and (ends_at is null or ends_at > now())),
      'openCodes', (select count(*) from private.gift_codes where revoked_at is null and redeemed_count < max_redemptions)
    ),
    'codes', coalesce((select jsonb_agg(jsonb_build_object(
      'id', g.id, 'code', g.code, 'label', g.label, 'redeemed', g.redeemed_count, 'max', g.max_redemptions,
      'revoked', g.revoked_at is not null, 'createdAt', g.created_at,
      'redeemedBy', coalesce((select jsonb_agg(jsonb_build_object('handle', p.handle, 'at', r.redeemed_at) order by r.redeemed_at desc)
        from private.gift_redemptions r join public.profiles p on p.id = r.profile_id where r.code_id = g.id), '[]'::jsonb)
    ) order by g.created_at desc) from private.gift_codes g), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'handle', p.handle,
      'published', exists(select 1 from public.published_profiles pp where pp.profile_id = p.id),
      'plan', case when e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now()) then 'pro' else 'free' end,
      'source', e.source, 'endsAt', e.ends_at, 'owner', u.email
    ) order by p.updated_at desc) from (
      select * from public.profiles order by updated_at desc limit 50
    ) p
    left join public.profile_entitlements e on e.profile_id = p.id
    left join auth.users u on u.id = p.owner_user_id), '[]'::jsonb)
  );
$$;

revoke all on function public.redeem_gift_code(text, uuid, text) from public, anon, authenticated;
revoke all on function public.admin_create_gift_codes(text, integer, text[]) from public, anon, authenticated;
revoke all on function public.admin_revoke_gift_code(uuid) from public, anon, authenticated;
revoke all on function public.admin_end_gifted_plan(uuid) from public, anon, authenticated;
revoke all on function public.admin_gift_overview() from public, anon, authenticated;
grant execute on function public.redeem_gift_code(text, uuid, text) to service_role;
grant execute on function public.admin_create_gift_codes(text, integer, text[]) to service_role;
grant execute on function public.admin_revoke_gift_code(uuid) to service_role;
grant execute on function public.admin_end_gifted_plan(uuid) to service_role;
grant execute on function public.admin_gift_overview() to service_role;
