const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

const sql = fs.readFileSync('supabase/migrations/20261021140300_billing_unresolved_events.sql', 'utf8');

test('billing_queue_health counts paid founder checkouts without a founder_slots row', () => {
  assert.match(sql, /founderUnassigned/);
  assert.match(sql, /product_key = 'founderLifetime'/);
  assert.match(sql, /not exists \(select 1 from public\.founder_slots fs where fs\.checkout_id = c\.id\)/);
});

test('two-plans migration keeps founderUnassigned and counts early-customer checkouts', () => {
  const next = fs.readFileSync('supabase/migrations/20261024000400_two_plans_checkout_lifecycle.sql', 'utf8');
  assert.match(next, /'founderUnassigned'/);
  assert.match(next, /product_key in \('proAnnualEarly','founderLifetime'\)/);
  assert.match(next, /not exists \(select 1 from public\.founder_slots fs where fs\.checkout_id = c\.id\)/);
});

test('billingAttentionRequired is true when founderUnassigned is positive', () => {
  const { billingAttentionRequired } = loadTs('src/lib/server/billing/queueHealth.ts');
  assert.equal(billingAttentionRequired({
    deadEvents: 0, overdueEvents: 0, uncertainCheckouts: 0, unresolvedEvents: 0, founderUnassigned: 1,
  }), true);
  assert.equal(billingAttentionRequired({
    deadEvents: 0, overdueEvents: 0, uncertainCheckouts: 0, unresolvedEvents: 0, founderUnassigned: 0,
  }), false);
});

test('sqlite founder unassigned mirrors postgres queue-health predicate', () => {
  const { countSqliteFounderUnassigned, ensureSqliteBillingSchema } = loadTs('tests/fixtures/billing/sqliteFounder.ts');
  const db = new DatabaseSync(':memory:');
  const checkout = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  ensureSqliteBillingSchema(db);
  db.prepare(`INSERT INTO billing_checkouts (id, user_id, profile_id, product_key, request_key, status, created_at)
    VALUES (?, 'u', 'p', 'proAnnualEarly', 'rk', 'paid', ?)`).run(checkout, new Date().toISOString());
  db.prepare('INSERT INTO billing_payments (payment_id, checkout_id, paid) VALUES (?, ?, 1)').run('pay-1', checkout);
  assert.equal(countSqliteFounderUnassigned(db), 1);
  db.prepare('UPDATE founder_slots SET checkout_id = ? WHERE slot = 1').run(checkout);
  assert.equal(countSqliteFounderUnassigned(db), 0);
});
