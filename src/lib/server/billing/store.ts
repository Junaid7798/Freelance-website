import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from '../config';
import { HttpError } from '../http';
import type { Json } from '../supabase/databaseTypes';
import type { BillingDatabase, BillingFunctions } from './databaseTypes';
import { object, optionalString, string, type DataObject } from './values';
import type { CheckoutBinding } from './projection';
import { PRICE_CENTS, type PriceKey } from '../../pricing/catalog';

export interface StoredCheckout extends CheckoutBinding { environment: string; status: string; url: string | null }
export function decodeCheckout(value: unknown): StoredCheckout {
  const data = object(value);
  const product = string(data.product_key);
  if (!Object.hasOwn(PRICE_CENTS, product) || typeof data.amount_cents !== 'number') throw new HttpError(503, 'Stored billing product needs review.');
  return { id: string(data.id), product: product as PriceKey, providerProduct: string(data.provider_product_id), amount: data.amount_cents,
    session: optionalString(data.provider_session_id), subscription: optionalString(data.provider_subscription_id),
    status: string(data.status), url: optionalString(data.checkout_url), environment: string(data.environment) };
}

export class BillingStore {
  private readonly client: SupabaseClient<BillingDatabase>;
  constructor(client?: SupabaseClient<BillingDatabase>) {
    const config = requireSupabaseConfig();
    this.client = client || createClient<BillingDatabase>(config.url, supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  async call<K extends keyof BillingFunctions>(name: K, args: BillingFunctions[K]['Args']): Promise<Json> {
    const { data, error } = await this.client.rpc(name, args);
    if (error) {
      const match = /^PT(400|401|403|404|409|422|503)$/.exec(error.code);
      if (match) throw new HttpError(Number(match[1]), error.message);
      throw new HttpError(503, 'Billing storage is unavailable. Please retry shortly.');
    }
    return data;
  }
  async accountState(account: string, profile: string): Promise<DataObject> {
    return object(await this.call('billing_account_state', { p_account_id: account, p_profile_id: profile }));
  }
  async ownedProfile(account: string, handle: string): Promise<string> {
    const result = object(await this.call('billing_account_profile', { p_account_id: account, p_handle: handle }));
    return string(result.profileId);
  }
}
