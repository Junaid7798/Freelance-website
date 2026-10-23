import 'server-only';
import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { deriveCheckoutRequestKey } from '../../../src/lib/server/billing/idempotency';
import type { PriceKey } from '../../../src/lib/pricing/catalog';
import { throwBillingCheckoutConflict } from './checkoutConflict';
import { FOUNDER_CHECKOUT_TTL_MS, ensureSqliteBillingSchema, releaseSqliteFounderReservations } from './sqliteFounder';
import {
  assertRequestKeyMatches, findAccountFounderCheckout, findProfileProductCheckout, type SqliteCheckoutRow,
} from './sqliteBillingPrepareLookup';

export interface SqlitePrepareResult { create: boolean; checkoutId: string; status: string; founderSlot: number | null }

function hasPaidPayment(db: DatabaseSync, checkoutId: string): boolean {
  const row = db.prepare('SELECT 1 AS ok FROM billing_payments WHERE checkout_id = ? AND paid = 1 LIMIT 1').get(checkoutId);
  return Boolean(row);
}

function toResult(row: SqliteCheckoutRow, create: boolean): SqlitePrepareResult {
  return { create, checkoutId: String(row.id), status: String(row.status), founderSlot: row.founder_slot as number | null };
}

function reserveFounderSlot(db: DatabaseSync, accountId: string, profileId: string, checkoutId: string, preferred: number | null): number {
  let slot = preferred;
  if (slot !== null) {
    const free = db.prepare('SELECT slot FROM founder_slots WHERE slot = ? AND user_id IS NULL').get(slot) as { slot: number } | undefined;
    if (!free) slot = null;
  }
  if (slot === null) {
    const next = db.prepare('SELECT slot FROM founder_slots WHERE user_id IS NULL ORDER BY slot LIMIT 1').get() as { slot: number } | undefined;
    if (!next) throwBillingCheckoutConflict('Founder allocation is full. Choose the standard lifetime plan.');
    slot = next.slot;
  }
  db.prepare(`UPDATE founder_slots SET user_id = ?, profile_id = ?, checkout_id = ?, reserved_at = ? WHERE slot = ?`)
    .run(accountId, profileId, checkoutId, new Date().toISOString(), slot);
  db.prepare('UPDATE billing_checkouts SET founder_slot = ? WHERE id = ?').run(slot, checkoutId);
  return slot;
}

function reviveRevokedCheckout(db: DatabaseSync, row: SqliteCheckoutRow, input: { accountId: string; profileId: string; product: PriceKey }, now: number): SqlitePrepareResult {
  const id = String(row.id);
  db.prepare(`UPDATE billing_checkouts SET status = 'creating', created_at = ? WHERE id = ?`).run(new Date(now).toISOString(), id);
  let founderSlot = row.founder_slot as number | null;
  if (input.product === 'founderLifetime') founderSlot = reserveFounderSlot(db, input.accountId, input.profileId, id, founderSlot);
  return { create: true, checkoutId: id, status: 'creating', founderSlot };
}

function handleRequestKeyHit(db: DatabaseSync, row: SqliteCheckoutRow, input: { accountId: string; profileId: string; product: PriceKey }, now: number): SqlitePrepareResult {
  assertRequestKeyMatches(row, input.profileId, input.product);
  const id = String(row.id);
  if (row.status === 'creating' || row.status === 'ready') return toResult(row, false);
  if (row.status === 'paid' || hasPaidPayment(db, id)) return toResult(row, false);
  if (row.status === 'revoked') return reviveRevokedCheckout(db, row, input, now);
  return toResult(row, false);
}

export function sqlitePrepareCheckout(db: DatabaseSync, input: {
  accountId: string; profileId: string; product: PriceKey; requestKey?: string;
}, now = Date.now()): SqlitePrepareResult {
  ensureSqliteBillingSchema(db);
  releaseSqliteFounderReservations(db, now);
  const requestKey = input.requestKey || deriveCheckoutRequestKey(input.accountId, input.product);
  const byKey = db.prepare('SELECT * FROM billing_checkouts WHERE user_id = ? AND request_key = ?').get(input.accountId, requestKey) as SqliteCheckoutRow | undefined;
  if (byKey) return handleRequestKeyHit(db, byKey, input, now);

  const pending = db.prepare(`
    SELECT * FROM billing_checkouts WHERE user_id = ? AND product_key = ?
      AND status IN ('creating','ready') AND created_at > ? ORDER BY created_at DESC LIMIT 1`)
    .get(input.accountId, input.product, new Date(now - FOUNDER_CHECKOUT_TTL_MS).toISOString()) as SqliteCheckoutRow | undefined;
  if (pending) {
    if (String(pending.profile_id) !== input.profileId) {
      throwBillingCheckoutConflict('You already have a pending checkout for this product on another profile.');
    }
    return toResult(pending, false);
  }

  const existing = findProfileProductCheckout(db, input.profileId, input.product);
  if (existing) return toResult(existing, false);

  if (input.product === 'founderLifetime') {
    const held = findAccountFounderCheckout(db, input.accountId, input.profileId);
    if (held) return toResult(held, false);
  }

  const id = randomUUID();
  db.prepare(`INSERT INTO billing_checkouts (id, user_id, profile_id, product_key, request_key, status, created_at, founder_slot)
    VALUES (?, ?, ?, ?, ?, 'creating', ?, NULL)`).run(id, input.accountId, input.profileId, input.product, requestKey, new Date(now).toISOString());
  let founderSlot: number | null = null;
  if (input.product === 'founderLifetime') founderSlot = reserveFounderSlot(db, input.accountId, input.profileId, id, null);
  return { create: true, checkoutId: id, status: 'creating', founderSlot };
}
