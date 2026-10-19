import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from '../config';
import { HttpError } from '../http';
import type { Json } from '../supabase/databaseTypes';
import type { AnalyticsDatabase, AnalyticsFunctions } from './databaseTypes';

export class AnalyticsStore {
  constructor(private readonly client: SupabaseClient<AnalyticsDatabase>) {}
  async call<K extends keyof AnalyticsFunctions>(name: K, args: AnalyticsFunctions[K]['Args']): Promise<Json> {
    const { data, error } = await this.client.rpc(name, args);
    if (error) {
      const status = /^PT(400|401|403|404|409|429|503)$/.exec(error.code);
      throw new HttpError(status ? Number(status[1]) : 503, status ? error.message.slice(0, 250) : 'The measurement service is unavailable.');
    }
    return data;
  }
}

export async function analyticsAccountStore(): Promise<AnalyticsStore> {
  const config = requireSupabaseConfig();
  const jar = await cookies();
  return new AnalyticsStore(createServerClient<AnalyticsDatabase>(config.url, config.key, { cookies: {
    getAll: () => jar.getAll(),
    setAll: (updates) => { for (const { name, value, options } of updates) jar.set(name, value, options); },
  } }));
}

export function analyticsStore(privileged = false): AnalyticsStore {
  const config = requireSupabaseConfig();
  return new AnalyticsStore(createClient<AnalyticsDatabase>(config.url, privileged ? supabaseSecret() : config.key,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }));
}
