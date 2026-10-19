import { accountClient, verifiedAccount } from '../../auth/server';
import { decodeSummary, type TrafficSummary } from '../../analytics/summary';
import { normalizeHandle } from '../../handles';
import { ownerSession, HttpError } from '../http';
import { dataBackend } from '../config';
import { analyticsAccountStore } from './store';
import { readLocalTraffic } from './local';

export async function readTraffic(handle: string, days: number, request: Request): Promise<TrafficSummary> {
  if (!normalizeHandle(handle) || ![1, 7, 30].includes(days)) throw new HttpError(400, 'Choose a profile and a 1, 7, or 30 day range.');
  if (dataBackend() !== 'supabase') return readLocalTraffic(handle, days, ownerSession(request).owner);
  await verifiedAccount(await accountClient());
  const store = await analyticsAccountStore();
  return decodeSummary(await store.call('account_read_traffic', { p_handle: handle, p_days: days }));
}
