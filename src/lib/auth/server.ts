import 'server-only';
import { cookies, headers } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, siteOrigin, supabaseSecret } from '../server/config';
import { HttpError, requestIsSecure } from '../server/http';
import type { Database } from '../server/supabase/databaseTypes';
import type { AccountUser } from './types';
import { accountTrust } from './trust';
import { assertCurrentAccountSession } from './accountSession';
export type { AccountUser } from './types';

type CookieStore = Awaited<ReturnType<typeof cookies>>;
const clients = new WeakMap<CookieStore, Promise<SupabaseClient<Database>>>();
const accounts = new WeakMap<SupabaseClient<Database>, Promise<AccountUser | null>>();

export async function accountClient(request?: Request): Promise<SupabaseClient<Database>> {
  const store = await cookies();
  const existing = clients.get(store);
  if (existing) return existing;
  const pending = createAccountClient(store, request);
  clients.set(store, pending);
  return pending;
}

async function createAccountClient(store: CookieStore, request?: Request): Promise<SupabaseClient<Database>> {
  const config = requireSupabaseConfig();
  const secure = requestIsSecure(request ?? new Request(siteOrigin(), { headers: await headers() }));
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
  let pending = accounts.get(client);
  if (!pending) {
    pending = readAccount(client);
    accounts.set(client, pending);
  }
  const user = await pending;
  if (required && !user) throw new HttpError(401, 'Sign in to continue.');
  if (required && !user?.accessAllowed) throw new HttpError(403, 'Confirm your email before continuing.');
  return user;
}

async function readAccount(client: SupabaseClient<Database>): Promise<AccountUser | null> {
  const { data, error } = await client.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') {
    const unavailable = error.name === 'AuthRetryableFetchError' || error.status !== undefined && error.status >= 500;
    throw new HttpError(unavailable ? 503 : 401, unavailable ? 'Account verification is unavailable. Please retry.' : 'Please sign in again to continue.');
  }
  const user = data.user;
  if (!user) return null;
  await assertCurrentAccountSession(client, user.id, privilegedDataClient());
  return { id: user.id, email: user.email || '', ...accountTrust(user) };
}
