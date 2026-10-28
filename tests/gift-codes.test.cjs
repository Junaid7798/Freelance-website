const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261021170000_gift_codes.sql'), 'utf8');

function assertConnectGrant(source) {
  const connectGrant = source.split(/\r?\n/).find((line) => line.includes('grant execute on function public.account_connect_hostname'));
  assert.match(connectGrant, /to authenticated;$/);
  assert.doesNotMatch(connectGrant, /anon/);
}

test('gift codes are one-year Pro grants and are not callable by visitors', () => {
  assert.match(migration, /duration_days = 365/);
  assert.match(migration, /source = 'manual'/);
  assert.match(migration, /grant execute on function public.redeem_gift_code\(text, uuid, text\) to service_role/);
  assert.doesNotMatch(migration, /grant execute on function public.redeem_gift_code[\s\S]*to (?:anon|authenticated)/);
  assert.doesNotMatch(migration, /grant execute on function public.admin_gift_overview\(\) to (?:anon|authenticated)/);
  const dashboard = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261021180000_admin_dashboard.sql'), 'utf8');
  assert.match(dashboard, /plan_grant/);
  assert.match(dashboard, /'accounts'/);
  assert.match(dashboard, /'leads'/);
  assert.match(dashboard, /grant execute on function public.admin_gift_overview\(\) to service_role/);
  assert.doesNotMatch(dashboard, /checkout_url|verification|encrypted_password/);
  const redeem = migration.slice(migration.indexOf('function public.redeem_gift_code'), migration.indexOf('function public.admin_create_gift_codes'));
  assert.ok(redeem.indexOf('gift_codes where code = normalized for update') < redeem.indexOf('insert into public.profile_entitlements'));
  const limits = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261021170300_gift_plan_limits.sql'), 'utf8');
  assert.match(limits, /e\.source = 'dodo'\) then 'paid'/);
  assert.match(limits, /then 'gift' else 'free'/);
  assert.match(limits, /planGrant' is distinct from 'paid'/);
  const live = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261023000100_trial_entitlements.sql'), 'utf8');
  assert.ok(live.indexOf("e.source = 'trial'") < live.indexOf("then 'gift' else 'free'"));
  assert.match(redeem, /source = 'manual'/);
  const endGift = migration.slice(migration.indexOf('function public.admin_end_gifted_plan'), migration.indexOf('revoke all on function public.admin_end_gifted_plan'));
  assert.match(endGift, /source = 'manual'/);
  assert.doesNotMatch(endGift, /trial/);
  assertConnectGrant(limits);
});

test('hostname grant checks accept LF and CRLF while rejecting visitor and service grants', () => {
  for (const newline of ['\n', '\r\n']) {
    const migrationWithGrant = (role) => ['begin;', `grant execute on function public.account_connect_hostname(text, text) to ${role};`, 'commit;'].join(newline);
    assert.doesNotThrow(() => assertConnectGrant(migrationWithGrant('authenticated')));
    for (const role of ['anon', 'service_role', 'authenticated, anon', 'authenticated, service_role']) {
      assert.throws(() => assertConnectGrant(migrationWithGrant(role)), assert.AssertionError);
    }
  }
});

test('a gift keeps the Flought name and a paid plan can hide it', () => {
  const { showsFloughtBadge, hasPaidAddons } = loadTs('src/lib/planGrant.ts');
  assert.equal(showsFloughtBadge({ planStatus: 'pro', planGrant: 'gift' }, false), true);
  assert.equal(hasPaidAddons({ planStatus: 'pro', planGrant: 'gift' }), false);
  assert.equal(showsFloughtBadge({ planStatus: 'pro', planGrant: 'paid' }, false), false);
  assert.equal(showsFloughtBadge({ planStatus: 'pro', planGrant: 'trial' }, false), false);
  assert.equal(hasPaidAddons({ planStatus: 'pro', planGrant: 'trial' }), true);
  assert.equal(showsFloughtBadge({ planStatus: 'free' }, false), true);
});

test('codes use the public form and only an allowlisted account id opens admin', () => {
  const { giftCodes, normalizeGiftCode, assertAdmin } = loadTs('src/lib/server/gifts/codes.ts');
  const batch = giftCodes(5);
  assert.equal(new Set(batch).size, 5);
  for (const code of batch) assert.equal(normalizeGiftCode(code.toLowerCase()), code);
  assert.throws(() => normalizeGiftCode('free-year'), /FL-XXXX-XXXX/);
  process.env.FLOUGHT_ADMIN_USER_IDS = ' 82D31E07-9B65-4410-AA13-18185A4CD901 ,other-id';
  assert.doesNotThrow(() => assertAdmin({ id: '82d31e07-9b65-4410-aa13-18185a4cd901', email: 'anyone@example.test', confirmed: true }));
  assert.throws(() => assertAdmin({ id: '2', email: 'friend@example.test', confirmed: true }), /cannot open the admin panel/);
  // Sign-up confirms every address, so an email match alone proves nothing and must not grant admin.
  process.env.FLOUGHT_ADMIN_EMAILS = 'owner@example.test';
  assert.throws(() => assertAdmin({ id: '3', email: 'owner@example.test', confirmed: true }), /cannot open the admin panel/);
  delete process.env.FLOUGHT_ADMIN_EMAILS;
  delete process.env.FLOUGHT_ADMIN_USER_IDS;
  assert.throws(() => assertAdmin({ id: '82d31e07-9b65-4410-aa13-18185a4cd901', email: 'owner@example.test', confirmed: true }), /cannot open the admin panel/);
});
