const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const profileA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const profileB = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function loadPrepare() {
  return loadTs('tests/fixtures/billing/sqliteBillingPrepare.ts');
}

function isCheckoutConflict(error, fragment) {
  return error && error.code === 'PT409' && String(error.message).includes(fragment);
}

test('sqlite prepare rejects request-key reuse with a different profile or product', () => {
  const { sqlitePrepareCheckout } = loadPrepare();
  const { deriveCheckoutRequestKey } = loadTs('src/lib/server/billing/idempotency.ts');
  const db = new DatabaseSync(':memory:');
  const key = deriveCheckoutRequestKey(account, 'proMonthly');
  sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proMonthly', requestKey: key });
  assert.throws(
    () => sqlitePrepareCheckout(db, { accountId: account, profileId: profileB, product: 'proMonthly', requestKey: key }),
    (error) => isCheckoutConflict(error, 'request key'),
  );
});

test('sqlite prepare rejects pending checkout on another profile for the same product', () => {
  const { sqlitePrepareCheckout } = loadPrepare();
  const db = new DatabaseSync(':memory:');
  sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proMonthly', requestKey: 'k-a' });
  assert.throws(
    () => sqlitePrepareCheckout(db, { accountId: account, profileId: profileB, product: 'proMonthly', requestKey: 'k-b' }),
    (error) => isCheckoutConflict(error, 'another profile'),
  );
});

test('sqlite prepare returns existing profile product checkout before inserting another', () => {
  const { sqlitePrepareCheckout } = loadPrepare();
  const db = new DatabaseSync(':memory:');
  const first = sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proAnnual' });
  db.prepare(`UPDATE billing_checkouts SET status = 'ready' WHERE id = ?`).run(first.checkoutId);
  const second = sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proAnnual' });
  assert.equal(second.create, false);
  assert.equal(second.checkoutId, first.checkoutId);
});

test('sqlite prepare returns the checkout tied to an existing early-customer slot', () => {
  const { sqlitePrepareCheckout } = loadPrepare();
  const db = new DatabaseSync(':memory:');
  const held = sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proAnnualEarly' });
  const again = sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proAnnualEarly' });
  assert.equal(again.create, false);
  assert.equal(again.checkoutId, held.checkoutId);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM billing_checkouts').get().total, 1);
});

test('sqlite prepare rejects early-customer reuse on a different profile when a slot is held', () => {
  const { sqlitePrepareCheckout } = loadPrepare();
  const db = new DatabaseSync(':memory:');
  const held = sqlitePrepareCheckout(db, { accountId: account, profileId: profileA, product: 'proAnnualEarly', requestKey: 'k1' });
  db.prepare(`UPDATE billing_checkouts SET status = 'paid' WHERE id = ?`).run(held.checkoutId);
  assert.throws(
    () => sqlitePrepareCheckout(db, { accountId: account, profileId: profileB, product: 'proAnnualEarly', requestKey: 'k2' }),
    (error) => isCheckoutConflict(error, 'early-customer price belongs to another profile'),
  );
});
