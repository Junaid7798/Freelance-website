alter table private.runtime_config add column billing_environment text
  check (billing_environment in ('test_mode','live_mode'));

create table public.billing_checkouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  profile_id uuid not null references public.profiles(id),
  request_key uuid not null,
  product_key text not null check (product_key in ('proMonthly','proAnnual','founderLifetime','lifetime')),
  provider_product_id text not null,
  amount_cents integer not null check (amount_cents > 0),
  environment text not null check (environment in ('test_mode','live_mode')),
  status text not null default 'creating' check (status in ('creating','ready','paid','revoked')),
  provider_session_id text unique,
  checkout_url text,
  provider_subscription_id text unique,
  customer_id text,
  subscription_status text,
  reconcile_token uuid,
  reconcile_until timestamptz,
  reconciled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, request_key)
);
create unique index billing_one_active_product on public.billing_checkouts(profile_id, product_key)
  where status in ('creating','ready','paid');
create index billing_reconcile_queue on public.billing_checkouts(reconciled_at nulls first);
alter table public.billing_checkouts enable row level security;
revoke all on public.billing_checkouts from public, anon, authenticated;
grant select, insert, update on public.billing_checkouts to service_role;

create table public.billing_events (
  event_id text primary key check (length(event_id) between 1 and 200),
  body_hash text not null check (body_hash ~ '^[a-f0-9]{64}$'),
  event_type text not null,
  hint jsonb not null,
  status text not null default 'pending' check (status in ('pending','retry','processed','dead')),
  attempts integer not null default 0 check (attempts between 0 and 8),
  lease_token uuid,
  lease_until timestamptz,
  next_attempt_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error text
);
create index billing_events_queue on public.billing_events(next_attempt_at)
  where status in ('pending','retry');
alter table public.billing_events enable row level security;
revoke all on public.billing_events from public, anon, authenticated;
grant select, insert, update on public.billing_events to service_role;

create table public.billing_payments (
  payment_id text primary key,
  checkout_id uuid not null references public.billing_checkouts(id),
  paid boolean not null,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_at timestamptz not null default now(),
  check (ends_at is null or (starts_at is not null and starts_at < ends_at))
);
create index billing_paid_periods on public.billing_payments(checkout_id, ends_at) where paid;
alter table public.billing_payments enable row level security;
revoke all on public.billing_payments from public, anon, authenticated;
grant select, insert, update on public.billing_payments to service_role;
