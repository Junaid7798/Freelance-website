const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

const migration = fs.readFileSync('supabase/migrations/20261021140100_billing_founder_lifecycle.sql', 'utf8');

test('founder TTL migration is definer-only with empty search_path and service_role grant', () => {
  assert.match(migration, /billing_release_founder_reservations[\s\S]*security definer[\s\S]*set search_path = ''/);
  assert.match(migration, /interval '60 minutes'/);
  assert.match(migration, /grant execute on function public\.billing_release_founder_reservations\(\) to service_role/);
  assert.doesNotMatch(migration, /grant execute on function public\.billing_release_founder_reservations\(\) to (?:anon|authenticated)/);
});

test('sqlite founder release clears stale reservations and counts remaining slots lazily', () => {
  const { ensureSqliteBillingSchema, releaseSqliteFounderReservations, countSqliteFounderRemaining, FOUNDER_CHECKOUT_TTL_MS } = loadTs('src/lib/server/billing/sqliteFounder.ts');
  const db = new DatabaseSync(':memory:');
  ensureSqliteBillingSchema(db);
  const old = new Date(Date.now() - FOUNDER_CHECKOUT_TTL_MS - 1000).toISOString();
  db.prepare(`INSERT INTO billing_checkouts (id, user_id, profile_id, product_key, status, created_at) VALUES (?, ?, ?, 'founderLifetime', 'ready', ?)`)
    .run('checkout-old', 'user-a', 'profile-a', old);
  db.prepare(`UPDATE founder_slots SET user_id = 'user-a', profile_id = 'profile-a', checkout_id = 'checkout-old', reserved_at = ? WHERE slot = 1`).run(old);
  assert.equal(releaseSqliteFounderReservations(db), 1);
  assert.equal(db.prepare(`SELECT status FROM billing_checkouts WHERE id = 'checkout-old'`).get().status, 'revoked');
  assert.equal(countSqliteFounderRemaining(db), 100);
  assert.equal(db.prepare('SELECT founder_slot FROM billing_checkouts WHERE id = ?').get('checkout-old').founder_slot, 1);
});
