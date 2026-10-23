import { privilegedDataClient } from '@/lib/auth/server';
import { normalizeHandle } from '../../handles';
import { HttpError } from '../http';
import type { Subscriber, SubscriberRepository } from '../repositories/types';
import { dataPrincipal } from './principal';
import { databaseError, subscriberResults } from './results';

export const supabaseSubscribers: SubscriberRepository = {
  async captureSubscriber(handle: string, address: string): Promise<void> {
    const username = normalizeHandle(handle);
    const email = address.trim().toLowerCase();
    if (!username || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    const { error } = await privilegedDataClient().rpc('capture_profile_lead', { p_handle: username, p_email: email });
    databaseError(error);
  },
  async readSubscribers(handle: string, owner: string): Promise<Subscriber[]> {
    const username = normalizeHandle(handle);
    if (!username) throw new HttpError(400, 'Choose a valid profile.');
    const actor = await dataPrincipal(owner);
    const result = actor.userId
      ? await actor.client.rpc('account_read_subscribers', { p_handle: username })
      : await actor.client.rpc('legacy_read_subscribers', { p_handle: username, p_owner_hash: actor.legacyHash || '' });
    databaseError(result.error);
    return subscriberResults(result.data);
  },
};
