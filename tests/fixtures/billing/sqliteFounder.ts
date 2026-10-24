import 'server-only';
import type { DatabaseSync } from 'node:sqlite';

export const FOUNDER_CHECKOUT_TTL_MS = 60 * 60 * 1000;

export function ensureSqliteBillingSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS billing_checkouts (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, profile_id TEXT NOT NULL, product_key TEXT NOT NULL,
      request_key TEXT, status TEXT NOT NULL DEFAULT 'creating', created_at TEXT NOT NULL, founder_slot INTEGER
    );
    CREATE TABLE IF NOT EXISTS billing_payments (
      payment_id TEXT PRIMARY KEY, checkout_id TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS founder_slots (
      slot INTEGER PRIMARY KEY CHECK (slot BETWEEN 1 AND 100),
      user_id TEXT, profile_id TEXT, checkout_id TEXT UNIQUE, reserved_at TEXT, claimed_at TEXT
    );
  `);
  const count = db.prepare('SELECT COUNT(*) AS total FROM founder_slots').get() as { total: number };
  if (count.total === 0) {
    const insert = db.prepare('INSERT INTO founder_slots(slot) VALUES (?)');
    for (let slot = 1; slot <= 100; slot += 1) insert.run(slot);
  }
}

// Reference model of billing_release_founder_reservations in 20261024000400_two_plans_checkout_lifecycle.sql.
// The SQLite model is a test aid only; it does not prove PostgreSQL behavior.
export function releaseSqliteFounderReservations(db: DatabaseSync, now = Date.now()): number {
  return releaseSqliteReservations(db, now).released;
}

export function releaseSqliteReservations(db: DatabaseSync, now = Date.now()): { released: number; expired: number } {
  ensureSqliteBillingSchema(db);
  const cutoff = new Date(now - FOUNDER_CHECKOUT_TTL_MS).toISOString();
  const stale = db.prepare(`
    SELECT fs.slot, c.id AS checkout_id FROM founder_slots fs
      JOIN billing_checkouts c ON c.id = fs.checkout_id
    WHERE c.status IN ('creating','ready')
      AND c.created_at <= ? AND fs.claimed_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM billing_payments p WHERE p.checkout_id = c.id AND p.paid = 1)
  `).all(cutoff) as { slot: number; checkout_id: string }[];
  const clear = db.prepare('UPDATE founder_slots SET user_id = NULL, profile_id = NULL, checkout_id = NULL, reserved_at = NULL WHERE slot = ?');
  const keepHint = db.prepare('UPDATE billing_checkouts SET founder_slot = COALESCE(founder_slot, ?) WHERE id = ?');
  const revoke = db.prepare(`UPDATE billing_checkouts SET status = 'revoked' WHERE id = ? AND status IN ('creating','ready')`);
  let released = 0;
  for (const row of stale) {
    keepHint.run(row.slot, row.checkout_id);
    clear.run(row.slot);
    revoke.run(row.checkout_id);
    released += 1;
  }
  // H4: unpaid checkouts of every product expire after the same 60 minutes; a paid payment keeps the checkout alive.
  const expired = db.prepare(`
    UPDATE billing_checkouts SET status = 'revoked'
    WHERE status IN ('creating','ready') AND created_at <= ?
      AND NOT EXISTS (SELECT 1 FROM billing_payments p WHERE p.checkout_id = billing_checkouts.id AND p.paid = 1)`).run(cutoff);
  return { released, expired: Number(expired.changes) };
}

export function countSqliteFounderUnassigned(db: DatabaseSync): number {
  ensureSqliteBillingSchema(db);
  const row = db.prepare(`
    SELECT COUNT(*) AS total FROM billing_checkouts c
    WHERE c.product_key IN ('proAnnualEarly','founderLifetime')
      AND (c.status = 'paid' OR EXISTS (SELECT 1 FROM billing_payments p WHERE p.checkout_id = c.id AND p.paid = 1))
      AND NOT EXISTS (SELECT 1 FROM founder_slots fs WHERE fs.checkout_id = c.id)
  `).get() as { total: number };
  return row.total;
}

export function countSqliteFounderRemaining(db: DatabaseSync, now = Date.now()): number {
  ensureSqliteBillingSchema(db);
  const cutoff = new Date(now - FOUNDER_CHECKOUT_TTL_MS).toISOString();
  const row = db.prepare(`
    SELECT COUNT(*) AS total FROM founder_slots fs
    WHERE fs.user_id IS NULL OR (
      fs.claimed_at IS NULL AND EXISTS (
        SELECT 1 FROM billing_checkouts c WHERE c.id = fs.checkout_id
          AND c.status IN ('creating','ready')
          AND c.created_at <= ? AND NOT EXISTS (SELECT 1 FROM billing_payments p WHERE p.checkout_id = c.id AND p.paid = 1)
      )
    )`).get(cutoff) as { total: number };
  return row.total;
}
