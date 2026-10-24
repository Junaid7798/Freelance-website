import 'server-only';
import { cacheLife } from 'next/cache';
import { readEarlyPlacesLeft } from './earlyPlaces';
import { BillingStore } from './store';

/** Cached for a minute so a busy pricing page does not query the database on every visit. */
export async function cachedEarlyPlacesLeft(): Promise<number | null> {
  'use cache';
  cacheLife('minutes');
  return readEarlyPlacesLeft(() => new BillingStore());
}
