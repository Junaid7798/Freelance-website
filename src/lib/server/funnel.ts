import 'server-only';
import { after } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { clampFunnelDays, isFunnelAudience, isFunnelStep, type FunnelAudience, type FunnelRow, type FunnelStep } from '../funnel';
import { dataBackend, requireSupabaseConfig, supabaseSecret } from './config';
import { HttpError } from './http';

export { FUNNEL_AUDIENCES, FUNNEL_STEPS, parseFunnelBody, isFunnelAudience, isFunnelStep } from '../funnel';

const DEFAULT_TIMEOUT_MS = 2000;
let client: SupabaseClient | undefined;

// Same privileged client as billing/store.ts: service key, no session. Created on first use so sqlite and tests never need it.
function funnelClient(): SupabaseClient {
  if (!client) {
    const config = requireSupabaseConfig();
    client = createClient(config.url, supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  return client;
}

// Counts one event. Resolves when the write settles or the time limit passes; never rejects. Counters exist only on the
// supabase backend, so sqlite (local development) and unconfigured environments do nothing. Values the database
// would reject are dropped here rather than sent.
export async function sendFunnelEvent(step: FunnelStep, audience?: FunnelAudience | null, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!isFunnelStep(step) || (audience !== undefined && audience !== null && !isFunnelAudience(audience))) return;
    if (dataBackend() !== 'supabase') return;
    const write = Promise.resolve(funnelClient().rpc('record_funnel_event', { p_step: step, p_audience: audience ?? null })).then(() => undefined);
    const limit = new Promise<void>((resolve) => { timer = setTimeout(resolve, timeoutMs); });
    await Promise.race([write, limit]);
  } catch { /* a missed counter must never reach a visitor */ }
  finally { if (timer) clearTimeout(timer); }
}

// Fire and forget. after() lets the response go first and keeps the function alive until the write ends; outside a
// request (a script, a test) after() throws and the write simply starts.
export function recordFunnel(step: FunnelStep, audience?: FunnelAudience | null): void {
  try {
    const task = (): Promise<void> => sendFunnelEvent(step, audience);
    try { after(task); } catch { void task(); }
  } catch { /* never throws */ }
}

// Admin read: the counters for the last `days` days (1..90). Throws an HttpError the admin route can pass on.
export async function readFunnelSummary(days: number): Promise<FunnelRow[]> {
  if (dataBackend() !== 'supabase') throw new HttpError(503, 'The funnel needs the shared database.');
  const { data, error } = await funnelClient().rpc('funnel_summary', { p_days: clampFunnelDays(days) });
  if (error || !Array.isArray(data)) throw new HttpError(503, 'Funnel counters are unavailable.');
  return data.filter((row): row is FunnelRow => typeof row === 'object' && row !== null && typeof row.day === 'string'
    && isFunnelStep(row.step) && isFunnelAudience(row.audience) && typeof row.events === 'number');
}
