import 'server-only';

import { privilegedDataClient } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';

/** The `public.builder_layout_schema_version()` value reported once 20261029000100, 20261031000100 and 20261031000200 are all applied. */
export const BUILDER_SCHEMA_VERSION = 2;
export const BUILDER_SCHEMA_TTL_MS = 60_000;
export const BUILDER_SCHEMA_FAILURE_TTL_MS = 10_000;

const MIGRATIONS = '20261029000100, 20261031000100 and 20261031000200';

let cached: { until: number; version: number | null } | undefined;
let pending: Promise<number | null> | undefined;

/** Test hook: forget the cached schema check. */
export function resetBuilderSchemaCache(): void {
  cached = undefined;
  pending = undefined;
}

async function readVersion(): Promise<number | null> {
  try {
    const { data, error } = await privilegedDataClient().rpc('builder_layout_schema_version');
    if (error) {
      console.warn(`[builder-schema] Could not read builder_layout_schema_version (${error.code || 'error'}); freeform layout writes stay off. Apply ${MIGRATIONS}.`);
      return null;
    }
    if (typeof data !== 'number' || !Number.isSafeInteger(data) || data < 0) {
      console.warn('[builder-schema] builder_layout_schema_version returned an unexpected value; freeform layout writes stay off.');
      return null;
    }
    if (data < BUILDER_SCHEMA_VERSION) console.warn(`[builder-schema] Database builder schema version is ${data}, need ${BUILDER_SCHEMA_VERSION}; freeform layout writes stay off. Apply ${MIGRATIONS}.`);
    return data;
  } catch {
    console.warn('[builder-schema] The database builder schema check failed; freeform layout writes stay off.');
    return null;
  }
}

/**
 * The database builder schema version, or null when it cannot be read. Supabase only: callers skip it on SQLite.
 * Results are cached briefly (failures for less time) so a recovered database is noticed quickly; `fresh` bypasses the cache.
 */
export async function builderSchemaVersion(options: { fresh?: boolean } = {}): Promise<number | null> {
  if (!options.fresh && cached && cached.until > Date.now()) return cached.version;
  if (!options.fresh && pending) return pending;
  const read = readVersion().then(version => {
    cached = { version, until: Date.now() + (version !== null && version >= BUILDER_SCHEMA_VERSION ? BUILDER_SCHEMA_TTL_MS : BUILDER_SCHEMA_FAILURE_TTL_MS) };
    return version;
  }).finally(() => { if (pending === read) pending = undefined; });
  pending = read;
  return read;
}

/** True when the backend can store freeform layouts: always on SQLite, and on Supabase only once the schema check succeeds. Fails closed. */
export async function builderSchemaReady(): Promise<boolean> {
  try {
    if (dataBackend() !== 'supabase') return true;
  } catch { return false; }
  const version = await builderSchemaVersion();
  return version !== null && version >= BUILDER_SCHEMA_VERSION;
}
