import 'server-only';
import { cookies, headers } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from '../server/config';
import { HttpError } from '../server/http';
import type { Database } from '../server/supabase/databaseTypes';
import type { AccountUser } from './types';
export type { AccountUser } from './types';

export async function accountClient(): Promise<SupabaseClient<Database>> {
  const config = requireSupabaseConfig();
  const store = await cookies();
  const forwarded = (await headers()).get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const secure = forwarded === 'https';
  return createServerClient<Database>(config.url, config.key, { cookieOptions: { httpOnly: true, sameSite: 'lax', secure, path: '/' }, cookies: {
    getAll: () => store.getAll(),
    setAll: (updates) => { for (const { name, value, options } of updates) store.set(name, value, options); },
  } });
}

export function publicDataClient(): SupabaseClient<Database> {
  const config = requireSupabaseConfig();
  return createClient<Database>(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export function privilegedDataClient(): SupabaseClient<Database> {
  const config = requireSupabaseConfig();
  return createClient<Database>(config.url, supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

export async function verifiedAccount(client: SupabaseClient<Database>, required = true): Promise<AccountUser | null> {
  const { data, error } = await client.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') throw new HttpError(401, 'Please sign in again to continue.');
  const user = data.user;
  if (!user) {
    if (required) throw new HttpError(401, 'Sign in to continue.');
    return null;
  }
  const confirmed = Boolean(user.email_confirmed_at);
  if (required && !confirmed) throw new HttpError(403, 'Confirm your email before continuing.');
  return { id: user.id, email: user.email || '', confirmed };
}
