import 'server-only';
import type { DatabaseSync } from 'node:sqlite';
import { ensureSqliteBillingSchema } from './sqliteFounder';

export function sqliteClaimFounderOnPayment(db: DatabaseSync, checkoutId: string): number | null {
  return sqliteClaimFounderForReceipts(db, checkoutId, [{ settled: true, paid: true }]);
}

export function sqliteClaimFounderForReceipts(db: DatabaseSync, checkoutId: string,
  receipts: ReadonlyArray<{ settled: boolean; paid: boolean }>): number | null {
  let slot: number | null = null;
  for (const receipt of receipts) {
    if (receipt.settled && receipt.paid) slot = sqliteClaimFounderOnPaymentOnce(db, checkoutId) ?? slot;
  }
  return slot;
}

function sqliteClaimFounderOnPaymentOnce(db: DatabaseSync, checkoutId: string): number | null {
  ensureSqliteBillingSchema(db);
  const checkout = db.prepare('SELECT user_id, profile_id, founder_slot FROM billing_checkouts WHERE id = ?').get(checkoutId) as
    { user_id: string; profile_id: string; founder_slot: number | null } | undefined;
  if (!checkout) return null;
  if (db.prepare('SELECT 1 FROM founder_slots WHERE checkout_id = ?').get(checkoutId)) {
    db.prepare('UPDATE founder_slots SET claimed_at = COALESCE(claimed_at, ?) WHERE checkout_id = ?').run(new Date().toISOString(), checkoutId);
    const row = db.prepare('SELECT slot FROM founder_slots WHERE checkout_id = ?').get(checkoutId) as { slot: number };
    return row.slot;
  }
  if (checkout.founder_slot !== null) {
    const reclaimed = db.prepare(`
      UPDATE founder_slots SET user_id = ?, profile_id = ?, checkout_id = ?, reserved_at = COALESCE(reserved_at, ?), claimed_at = ?
      WHERE slot = ? AND user_id IS NULL`).run(checkout.user_id, checkout.profile_id, checkoutId, new Date().toISOString(), new Date().toISOString(), checkout.founder_slot);
    if (reclaimed.changes === 1) return checkout.founder_slot;
  }
  const next = db.prepare('SELECT slot FROM founder_slots WHERE user_id IS NULL ORDER BY slot LIMIT 1').get() as { slot: number } | undefined;
  if (!next) return null;
  db.prepare(`UPDATE founder_slots SET user_id = ?, profile_id = ?, checkout_id = ?, reserved_at = ?, claimed_at = ? WHERE slot = ?`)
    .run(checkout.user_id, checkout.profile_id, checkoutId, new Date().toISOString(), new Date().toISOString(), next.slot);
  return next.slot;
}
