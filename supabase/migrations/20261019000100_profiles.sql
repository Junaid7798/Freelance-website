create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  payload_id text not null check (length(payload_id) between 1 and 100),
  handle text not null unique,
  owner_user_id uuid references auth.users(id) on delete restrict,
  legacy_owner_hash text check (legacy_owner_hash ~ '^[a-f0-9]{64}$'),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  revision integer not null default 1 check (revision > 0),
  legacy_grandfathered boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_exactly_one_owner check (
    (owner_user_id is not null)::integer + (legacy_owner_hash is not null)::integer = 1
  ),
  constraint profiles_payload_identity check (draft ->> 'id' is not null and draft ->> 'id' = payload_id),
  constraint profiles_payload_handle check (draft ->> 'username' is not null and draft ->> 'username' = handle),
  constraint profiles_normalized_handle check (
    handle ~ '^[a-z0-9][a-z0-9._-]{0,59}$' and handle not like '%..%'
  )
);
create unique index profiles_account_payload on public.profiles(owner_user_id, payload_id)
  where owner_user_id is not null;
create unique index profiles_legacy_payload on public.profiles(legacy_owner_hash, payload_id)
  where legacy_owner_hash is not null;
create index profiles_account_recent on public.profiles(owner_user_id, updated_at desc);
create index profiles_legacy_recent on public.profiles(legacy_owner_hash, updated_at desc);

create table public.published_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  handle text not null unique,
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  legacy_grandfathered boolean not null default false,
  published_at timestamptz not null default now(),
  constraint published_payload_handle check (document ->> 'username' is not null and document ->> 'username' = handle)
);

create table public.profile_leads (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and length(email) <= 254),
  captured_at timestamptz not null default now(),
  unique(profile_id, email)
);
create index profile_leads_recent on public.profile_leads(profile_id, captured_at desc);

create table private.legacy_claim_history (
  legacy_owner_hash text primary key check (legacy_owner_hash ~ '^[a-f0-9]{64}$'),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  claimed_at timestamptz not null default now(),
  profile_count integer not null default 0,
  asset_count integer not null default 0
);

alter table public.profiles enable row level security;
alter table public.published_profiles enable row level security;
alter table public.profile_leads enable row level security;
alter table private.legacy_claim_history enable row level security;
revoke all on public.profiles, public.published_profiles, public.profile_leads
  from public, anon, authenticated;
revoke all on private.legacy_claim_history from public, anon, authenticated;
grant select, insert, update, delete on public.profiles, public.published_profiles,
  public.profile_leads, private.legacy_claim_history to service_role;
