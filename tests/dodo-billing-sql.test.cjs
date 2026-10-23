const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = 'supabase/migrations/20261019';
const read = (name) => fs.readFileSync(base + name, 'utf8');

test('billing tables are service-only, durable, bounded and unique', () => {
  const sql = read('000800_billing.sql');
  for (const table of ['billing_checkouts', 'billing_events', 'billing_payments']) {
    assert.match(sql, new RegExp(`alter table public.${table} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on public.${table} from public, anon, authenticated`));
  }
  assert.match(sql, /unique\s*\(user_id, request_key\)/i);
  assert.match(sql, /provider_session_id text unique/i);
  assert.match(sql, /event_id text primary key/i);
  assert.match(sql, /billing_environment text/);
});

test('founder allocation serializes globally and TTL release is added in phase six migration', () => {
  const sql = read('000900_founder.sql');
  const ttl = fs.readFileSync('supabase/migrations/20261021140100_billing_founder_lifecycle.sql', 'utf8');
  assert.match(sql, /generate_series\(1, 100\)/);
  assert.match(sql, /user_id uuid unique/i);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /email_confirmed_at is not null/);
  assert.match(sql, /owner_user_id = p_account_id/);
  assert.match(sql, /status in \('creating','ready','paid'\)/);
  assert.match(ttl, /billing_release_founder_reservations/);
  assert.match(ttl, /set user_id = null/);
  assert.match(sql, /grant execute .* to service_role/);
  assert.doesNotMatch(sql, /grant execute .* to authenticated/);
});

test('inbox has durable leases, bounded retry/dead-letter state, and payload conflict detection', () => {
  const sql = read('000810_billing_inbox.sql');
  assert.match(sql, /for update skip locked/i);
  assert.match(sql, /attempts < 8/);
  assert.match(sql, /lease_token = p_token/);
  assert.match(sql, /body_hash <> p_hash/);
  assert.match(sql, /'dead'/);
});

test('snapshot application fences late workers and updates payment, entitlement and event in one transaction', () => {
  const sql = read('000910_billing_projection.sql');
  assert.match(sql, /reconcile_token = p_token/);
  assert.match(sql, /reconcile_until > now\(\)/);
  assert.match(sql, /insert into public.billing_payments/);
  assert.match(sql, /insert into public.profile_entitlements/);
  assert.match(sql, /starts_at <= now\(\)/);
  assert.match(sql, /update public.billing_events set status = 'processed'/);
  assert.match(sql, /claimed_at = coalesce\(claimed_at, now\(\)\)/);
});

const twoPlans = fs.readFileSync('supabase/migrations/20261024000400_two_plans_checkout_lifecycle.sql', 'utf8');

test('two-plans migration prices only the three live products and keeps retired keys readable', () => {
  assert.match(twoPlans, /when 'proMonthly' then 600 when 'proAnnual' then 4800/);
  assert.match(twoPlans, /when 'proAnnualEarly' then 3600/);
  assert.match(twoPlans, /product_key in \('proMonthly','proAnnual','proAnnualEarly','founderLifetime','lifetime'\)/);
  const prepare = twoPlans.slice(twoPlans.indexOf('function public.billing_prepare_checkout'), twoPlans.indexOf('function public.billing_account_state'));
  assert.doesNotMatch(prepare, /'founderLifetime'|'lifetime'/);
});

test('two-plans migration expires stale unpaid checkouts of every product after 60 minutes unless paid', () => {
  const release = twoPlans.slice(twoPlans.indexOf('function public.billing_release_founder_reservations'), twoPlans.indexOf('function public.billing_prepare_checkout'));
  assert.match(release, /update public\.billing_checkouts c set status = 'revoked'\s+where c\.status in \('creating','ready'\) and c\.created_at <= now\(\) - interval '60 minutes'\s+and not exists \(select 1 from public\.billing_payments p where p\.checkout_id = c\.id and p\.paid\)/);
  assert.doesNotMatch(release.slice(release.indexOf('update public.billing_checkouts c set')), /product_key/);
  assert.match(release, /jsonb_build_object\('released', released, 'expired', expired\)/);
});

test('two-plans migration keeps every checkout session in a history that attach, find and apply maintain', () => {
  assert.match(twoPlans, /add column if not exists provider_session_history text\[\] not null default '\{\}'/);
  assert.match(twoPlans, /provider_session_history = case when p_session = any\(provider_session_history\)/);
  assert.match(twoPlans, /p_session = any\(c\.provider_session_history\)/);
  assert.match(twoPlans, /provider_session_history \|\| \(p_snapshot->>'session'\)/);
  assert.match(twoPlans, /The session history is kept/);
});

test('two-plans migration reports sold out exactly and exposes earlyRemaining', () => {
  assert.equal(twoPlans.match(/The early-customer price is sold out\./g).length, 2);
  assert.match(twoPlans, /raise sqlstate 'PT409' using message = 'The early-customer price is sold out\.'/);
  assert.match(twoPlans, /'earlyRemaining'/);
  assert.doesNotMatch(twoPlans, /'founderRemaining'/);
  assert.match(twoPlans, /grant execute on function public\.billing_prepare_checkout\(uuid,uuid,text,uuid,text,integer,text\) to service_role/);
  assert.doesNotMatch(twoPlans, /to (?:anon|authenticated)/);
});
