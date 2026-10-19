import { accountClient, privilegedDataClient, verifiedAccount } from '@/lib/auth/server';
import { HttpError } from '../http';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './databaseTypes';

export interface DataPrincipal { client: SupabaseClient<Database>; userId: string | null; legacyHash: string | null }

export async function dataPrincipal(owner: string): Promise<DataPrincipal> {
  if (!owner.startsWith('account:')) {
    if (!/^[a-f0-9]{64}$/.test(owner)) throw new HttpError(403, 'Could not verify browser ownership.');
    return { client: privilegedDataClient(), userId: null, legacyHash: owner };
  }
  const client = await accountClient();
  const user = await verifiedAccount(client);
  if (!user || owner !== 'account:' + user.id) throw new HttpError(401, 'Sign in again before continuing.');
  return { client, userId: user.id, legacyHash: null };
}
