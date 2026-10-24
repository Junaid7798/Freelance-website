import 'server-only';
import { sqliteProfiles } from './sqliteProfiles';
import { sqliteSubscribers } from './sqliteSubscribers';
import { sqliteAssets } from './sqliteAssets';
import { sqliteWaitlist } from './sqliteWaitlist';
import type { Repositories } from './types';
import { requireSupabaseConfig } from '../config';
import { supabaseProfiles } from '../supabase/profiles';
import { supabaseSubscribers } from '../supabase/subscribers';
import { supabaseAssets } from '../supabase/assets';
import { supabaseWaitlist } from '../supabase/waitlist';

const sqlite: Repositories = { profiles: sqliteProfiles, subscribers: sqliteSubscribers, assets: sqliteAssets, waitlist: sqliteWaitlist };
const supabase: Repositories = { profiles: supabaseProfiles, subscribers: supabaseSubscribers, assets: supabaseAssets, waitlist: supabaseWaitlist };

export function selectRepositories(backend: string | undefined = process.env.FLOUGHT_DATA_BACKEND): Repositories {
  if (backend === undefined || backend === 'sqlite') return sqlite;
  if (backend === 'supabase') { requireSupabaseConfig(); return supabase; }
  throw new Error(`Unsupported FLOUGHT_DATA_BACKEND: ${backend}. Choose sqlite or supabase.`);
}
