create table public.profile_entitlements (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  tier text not null default 'free' check (tier in ('free','pro')),
  status text not null default 'inactive' check (status in ('inactive','active','cancelled','past_due')),
  source text not null default 'manual' check (source in ('manual','dodo','legacy')),
  ends_at timestamptz,
  provider_customer_id text,
  provider_subscription_id text unique,
  updated_at timestamptz not null default now()
);
alter table public.profile_entitlements enable row level security;
revoke all on public.profile_entitlements from public, anon, authenticated;
grant select, insert, update, delete on public.profile_entitlements to service_role;
grant select on public.profile_entitlements to authenticated;
create policy profile_entitlements_owner_read on public.profile_entitlements for select to authenticated
  using (exists (select 1 from public.profiles p
    where p.id = profile_id and p.owner_user_id = (select auth.uid())));

create table private.runtime_config (
  id boolean primary key default true check (id),
  quota_enforcement boolean not null default false
);
insert into private.runtime_config(id, quota_enforcement) values (true, false);
alter table private.runtime_config enable row level security;
revoke all on private.runtime_config from public, anon, authenticated;
grant select, update on private.runtime_config to service_role;

create function private.profile_document(p_profile_id uuid, p_document jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p_document || jsonb_build_object('planStatus', case when exists (
    select 1 from public.profile_entitlements e where e.profile_id = p_profile_id
      and e.tier = 'pro' and e.status = 'active' and (e.ends_at is null or e.ends_at > now())
  ) then 'pro' else 'free' end, 'isVerified', false);
$$;
revoke all on function private.profile_document(uuid, jsonb) from public, anon, authenticated;

create function private.public_profile_document(p_profile_id uuid,p_document jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare document jsonb := private.profile_document(p_profile_id,p_document);
begin
  if document is null then return null; end if;
  if (select quota_enforcement from private.runtime_config where id)
    and document ->> 'planStatus' = 'free' then
    document := document || jsonb_build_object('pixelConfig','{}'::jsonb,
      'seoConfig',jsonb_build_object('appendUtmParams',
        coalesce(p_document #> '{seoConfig,appendUtmParams}','true'::jsonb)));
  end if;
  return document;
end;
$$;
revoke all on function private.public_profile_document(uuid,jsonb) from public, anon, authenticated;
