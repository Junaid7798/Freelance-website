import 'server-only';
import { EARLY_CUSTOMER_CAP } from '../../pricing/catalog';
import { dataBackend } from '../config';
import type { BillingStore } from './store';

/** A whole number between 0 and the cap, or null when the database answer cannot be trusted. */
export function earlyPlacesFrom(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= EARLY_CUSTOMER_CAP ? value : null;
}

/** Early-customer places left for the signed-out pricing page; null when the count is unavailable. */
export async function readEarlyPlacesLeft(createStore: () => BillingStore): Promise<number | null> {
  if (dataBackend() !== 'supabase') return null;
  try { return earlyPlacesFrom(await createStore().call('billing_early_places_left', {})); }
  catch { return null; }
}
