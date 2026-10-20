const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

test('sqlite late payment reclaims the original founder slot when it is still free', () => {
  const { sqlitePrepareCheckout } = loadTs('src/lib/server/billing/sqliteBillingPrepare.ts');
  const { releaseSqliteFounderReservations, FOUNDER_CHECKOUT_TTL_MS } = loadTs('src/lib/server/billing/sqliteFounder.ts');
  const { sqliteClaimFounderOnPayment } = loadTs('src/lib/server/billing/sqliteFounderPayment.ts');
  const db = new DatabaseSync(':memory:');
  const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const profile = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const now = Date.now();
  const created = sqlitePrepareCheckout(db, { accountId: account, profileId: profile, product: 'founderLifetime' }, now);
  releaseSqliteFounderReservations(db, now + FOUNDER_CHECKOUT_TTL_MS + 1000);
  const slot = sqliteClaimFounderOnPayment(db, created.checkoutId);
  assert.equal(slot, 1);
  const row = db.prepare('SELECT slot, checkout_id FROM founder_slots WHERE slot = 1').get();
  assert.equal(row.checkout_id, created.checkoutId);
});
