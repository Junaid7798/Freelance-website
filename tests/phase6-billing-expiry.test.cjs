// SQLite reference model of the H4 expiry in 20261024000400_two_plans_checkout_lifecycle.sql.
// It mirrors the intended rules only; it is not proof of PostgreSQL behaviour.
const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const profile = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const otherProfile = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const { sqlitePrepareCheckout } = loadTs('tests/fixtures/billing/sqliteBillingPrepare.ts');
const { releaseSqliteReservations, ensureSqliteBillingSchema, FOUNDER_CHECKOUT_TTL_MS } = loadTs('tests/fixtures/billing/sqliteFounder.ts');
const { deriveCheckoutRequestKey } = loadTs('src/lib/server/billing/idempotency.ts');
const status = (db, id) => db.prepare('SELECT status FROM billing_checkouts WHERE id = ?').get(id).status;
const STALE = FOUNDER_CHECKOUT_TTL_MS + 1000;
const plain = (value) => ({ ...value });

test('a stale unpaid monthly checkout is revoked and a new request key creates a fresh checkout', () => {
  const db = new DatabaseSync(':memory:');
  const now = Date.now();
  const stale = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proMonthly' }, now);
  assert.equal(stale.create, true);
  assert.deepEqual(plain(releaseSqliteReservations(db, now + STALE)), { released: 0, expired: 1 });
  assert.equal(status(db, stale.checkoutId), 'revoked');
  const fresh = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proMonthly', requestKey: 'new-key' }, now + STALE + 1000);
  assert.equal(fresh.create, true);
  assert.notEqual(fresh.checkoutId, stale.checkoutId);
  assert.equal(status(db, fresh.checkoutId), 'creating');
});

test('an unpaid checkout younger than the TTL is not revoked', () => {
  const db = new DatabaseSync(':memory:');
  const now = Date.now();
  const young = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proAnnual' }, now);
  assert.deepEqual(plain(releaseSqliteReservations(db, now + FOUNDER_CHECKOUT_TTL_MS - 1000)), { released: 0, expired: 0 });
  assert.equal(status(db, young.checkoutId), 'creating');
});

test('a stale checkout with a paid payment is not revoked, an unpaid receipt does not protect it', () => {
  const db = new DatabaseSync(':memory:');
  const now = Date.now();
  const paid = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proMonthly' }, now);
  db.prepare('INSERT INTO billing_payments (payment_id, checkout_id, paid) VALUES (?, ?, 1)').run('pay-1', paid.checkoutId);
  assert.deepEqual(plain(releaseSqliteReservations(db, now + STALE)), { released: 0, expired: 0 });
  assert.equal(status(db, paid.checkoutId), 'creating');
  const unpaid = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proAnnual', requestKey: 'k2' }, now);
  db.prepare('INSERT INTO billing_payments (payment_id, checkout_id, paid) VALUES (?, ?, 0)').run('pay-2', unpaid.checkoutId);
  assert.equal(releaseSqliteReservations(db, now + STALE).expired, 1);
  assert.equal(status(db, unpaid.checkoutId), 'revoked');
});

test('the same request key after expiry revives the same checkout', () => {
  const db = new DatabaseSync(':memory:');
  const now = Date.now();
  const key = deriveCheckoutRequestKey(account, 'proMonthly');
  const first = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proMonthly', requestKey: key }, now);
  const revived = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proMonthly', requestKey: key }, now + STALE);
  assert.equal(revived.create, true);
  assert.equal(revived.checkoutId, first.checkoutId);
  assert.equal(status(db, first.checkoutId), 'creating');
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM billing_checkouts').get().total, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM founder_slots WHERE user_id IS NOT NULL').get().total, 0);
});

test('an expired early-customer checkout releases its slot while other products never hold one', () => {
  const db = new DatabaseSync(':memory:');
  const now = Date.now();
  const early = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proAnnualEarly' }, now);
  const other = sqlitePrepareCheckout(db, { accountId: account, profileId: otherProfile, product: 'proMonthly', requestKey: 'k2' }, now);
  assert.equal(early.founderSlot, 1);
  assert.equal(other.founderSlot, null);
  assert.deepEqual(plain(releaseSqliteReservations(db, now + STALE)), { released: 1, expired: 1 });
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM founder_slots WHERE user_id IS NOT NULL').get().total, 0);
});

test('a sold-out early-customer price raises the exact conflict the server falls back on', () => {
  const db = new DatabaseSync(':memory:');
  ensureSqliteBillingSchema(db);
  db.prepare(`UPDATE founder_slots SET user_id = 'someone', profile_id = 'p', checkout_id = 'c-' || slot, claimed_at = '2026-01-01T00:00:00.000Z'`).run();
  assert.throws(
    () => sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proAnnualEarly' }),
    (error) => error.code === 'PT409' && error.message === 'The early-customer price is sold out.',
  );
  assert.equal(sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'proAnnual' }).create, true);
});
