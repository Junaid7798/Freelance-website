const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

test('checkout idempotency key is stable per account and product', () => {
  const { deriveCheckoutRequestKey, checkoutRequestKey } = loadTs('src/lib/server/billing/idempotency.ts');
  const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const first = deriveCheckoutRequestKey(account, 'proMonthly');
  const second = deriveCheckoutRequestKey(account, 'proMonthly');
  assert.equal(first, second);
  assert.notEqual(first, deriveCheckoutRequestKey(account, 'proAnnual'));
  assert.equal(checkoutRequestKey(account, 'proMonthly', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', null), 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
});

test('prepare checkout migration reuses pending account product within sixty minutes', () => {
  const sql = fs.readFileSync('supabase/migrations/20261021140100_billing_founder_lifecycle.sql', 'utf8');
  assert.match(sql, /user_id = p_account_id and product_key = p_product/);
  assert.match(sql, /interval '60 minutes'/);
  assert.match(sql, /security definer[\s\S]*set search_path = ''/);
});

test('the derived checkout key is per profile, so a second profile of one account can buy', () => {
  const { deriveCheckoutRequestKey, checkoutRequestKey } = loadTs('src/lib/server/billing/idempotency.ts');
  const account = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const profileA = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const profileB = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  assert.notEqual(deriveCheckoutRequestKey(account, 'proAnnual', profileA), deriveCheckoutRequestKey(account, 'proAnnual', profileB));
  assert.notEqual(deriveCheckoutRequestKey(account, 'proAnnual', profileA), deriveCheckoutRequestKey(account, 'proAnnual'));
  assert.equal(deriveCheckoutRequestKey(account, 'proAnnual', profileA), deriveCheckoutRequestKey(account, 'proAnnual', profileA));
  assert.equal(checkoutRequestKey(account, 'proMonthly', null, null, profileA), deriveCheckoutRequestKey(account, 'proMonthly', profileA));
});
