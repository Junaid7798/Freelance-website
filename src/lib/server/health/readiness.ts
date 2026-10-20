import 'server-only';
import { dataBackend } from '../config';
import { getDatabase } from '../database';
import { getPublishedProfile } from '../profiles';

export interface ReadinessChecks {
  database: boolean;
  billingConfig: boolean;
  mailConfig: boolean;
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
  return { database, billingConfig: billingConfigReady(), mailConfig: mailConfigReady() };
}
