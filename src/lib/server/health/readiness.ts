import 'server-only';
import { dataBackend } from '../config';
import { getDatabase } from '../database';
import { getPublishedProfile } from '../profiles';
import { builderSchemaReady, builderSchemaVersion } from '../builderSchema';
import { builderLayoutRequested } from '../layoutCommerce';

export interface ReadinessChecks {
  database: boolean;
  billingConfig: boolean;
  mailConfig: boolean;
  /** False only when freeform layout writes are requested (BUILDER_LAYOUT_WRITES_ENABLED) but the database schema is not verified. */
  builderLayout: boolean;
  /** The database builder schema version (2 once all builder migrations are applied); null on SQLite or when it cannot be read. */
  builderSchemaVersion: number | null;
}

function billingConfigReady(): boolean {
  if (dataBackend() !== 'supabase') return true;
  const required = ['DODO_ENVIRONMENT', 'DODO_API_KEY', 'DODO_WEBHOOK_SECRET', 'BILLING_RECONCILE_SECRET', 'NEXT_PUBLIC_SITE_URL'];
  return required.every((name) => Boolean(process.env[name]?.trim()));
}

function mailConfigReady(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM?.trim());
}

export async function readinessChecks(): Promise<ReadinessChecks> {
  let database = false;
  try {
    if (dataBackend() === 'supabase') {
      await getPublishedProfile('flought-readiness-probe');
      database = true;
    } else {
      getDatabase().prepare('SELECT 1').get();
      database = true;
    }
  } catch { database = false; }
  const builderSchema = await builderSchemaVersionForReadiness();
  const builderLayout = !builderLayoutRequested() || await builderSchemaReady();
  return { database, billingConfig: billingConfigReady(), mailConfig: mailConfigReady(), builderLayout, builderSchemaVersion: builderSchema };
}

async function builderSchemaVersionForReadiness(): Promise<number | null> {
  try {
    if (dataBackend() !== 'supabase') return null;
    return await builderSchemaVersion({ fresh: true });
  } catch { return null; }
}
