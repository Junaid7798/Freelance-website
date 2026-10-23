import 'server-only';
import type { DatabaseSync } from 'node:sqlite';
import type { PriceKey } from '../../../src/lib/pricing/catalog';
import { throwBillingCheckoutConflict } from './checkoutConflict';

export type SqliteCheckoutRow = Record<string, unknown> & {
  id: string; profile_id: string; product_key: string; status: string; founder_slot: number | null;
};

export function assertRequestKeyMatches(row: SqliteCheckoutRow, profileId: string, product: PriceKey): void {
  if (String(row.profile_id) !== profileId || String(row.product_key) !== product) {
    throwBillingCheckoutConflict('This request key was already used for another checkout.');
  }
}

export function findProfileProductCheckout(db: DatabaseSync, profileId: string, product: PriceKey): SqliteCheckoutRow | undefined {
  return db.prepare(`
    SELECT * FROM billing_checkouts WHERE profile_id = ? AND product_key = ?
      AND status IN ('creating','ready','paid') LIMIT 1`).get(profileId, product) as SqliteCheckoutRow | undefined;
}

export function findAccountFounderCheckout(db: DatabaseSync, accountId: string, profileId: string): SqliteCheckoutRow | undefined {
  const slot = db.prepare('SELECT checkout_id, profile_id FROM founder_slots WHERE user_id = ? LIMIT 1').get(accountId) as
    { checkout_id: string | null; profile_id: string | null } | undefined;
  if (!slot?.checkout_id) return undefined;
  if (slot.profile_id && slot.profile_id !== profileId) {
    throwBillingCheckoutConflict('Your founder allocation belongs to another profile. Choose the standard lifetime plan.');
  }
  return db.prepare('SELECT * FROM billing_checkouts WHERE id = ?').get(slot.checkout_id) as SqliteCheckoutRow | undefined;
}
