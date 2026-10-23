const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

test('sqlite checkout revives after TTL release with the same derived request key', () => {
  const { sqlitePrepareCheckout } = loadTs('tests/fixtures/billing/sqliteBillingPrepare.ts');
  const { releaseSqliteFounderReservations, FOUNDER_CHECKOUT_TTL_MS } = loadTs('tests/fixtures/billing/sqliteFounder.ts');
  const { deriveCheckoutRequestKey } = loadTs('src/lib/server/billing/idempotency.ts');
  const db = new DatabaseSync(':memory:');
  const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const profile = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const now = Date.now();
  const first = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'founderLifetime' }, now);
  assert.equal(first.create, true);
  assert.equal(first.founderSlot, 1);
  releaseSqliteFounderReservations(db, now + FOUNDER_CHECKOUT_TTL_MS + 1000);
  const revived = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'founderLifetime', requestKey: deriveCheckoutRequestKey(account, 'founderLifetime') }, now + FOUNDER_CHECKOUT_TTL_MS + 2000);
  assert.equal(revived.create, true);
  assert.equal(revived.checkoutId, first.checkoutId);
  assert.equal(revived.founderSlot, 1);
  const pending = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'founderLifetime' }, now + FOUNDER_CHECKOUT_TTL_MS + 3000);
  assert.equal(pending.create, false);
  const slots = db.prepare('SELECT COUNT(*) AS total FROM founder_slots WHERE user_id IS NOT NULL').get().total;
  assert.equal(slots, 1);
});
