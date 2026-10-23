import { timingSafeEqual } from 'node:crypto';
import { dataBackend } from '@/lib/server/config';
import { apiError, HttpError } from '@/lib/server/http';
import { providerConfig } from '@/lib/server/billing/catalog';
import { DodoProvider } from '@/lib/server/billing/provider';
import { billingAttentionRequired, parseBillingQueueHealth, parseReleaseResult, processInboxEvent, reconcileCheckout } from '@/lib/server/billing/reconcile';
import { BillingStore } from '@/lib/server/billing/store';
import { object, string } from '@/lib/server/billing/values';

export const maxDuration = 120;

function authorizeWorker(request: Request): void {
  const secret = process.env.BILLING_RECONCILE_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, 'Billing reconciliation is unavailable.');
  const actual = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new HttpError(401, 'Invalid billing worker credential.');
}

export async function POST(request: Request): Promise<Response> {
  try {
    authorizeWorker(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Billing storage is unavailable.');
    const config = providerConfig();
    const store = new BillingStore();
    const provider = new DodoProvider(config);
    const release = parseReleaseResult(await store.call('billing_release_founder_reservations', {}));
    if (release.released || release.expired) console.info('billing reservations released', release);
    await store.call('rate_limit_windows_cleanup', {});
    const result = await processInboxEvent(store, provider, config.environment);
    let repaired = 0;
    if (result === 'idle') {
      const candidates = await store.call('billing_reconcile_candidates', { p_environment: config.environment });
      if (Array.isArray(candidates) && candidates.length) {
        await reconcileCheckout(store, provider, config.environment, string(object(candidates[0]).id));
        repaired = 1;
      }
    }
    const health = parseBillingQueueHealth(await store.call('billing_queue_health', {}));
    const attentionRequired = billingAttentionRequired(health);
    return Response.json({ event: result, repaired, attentionRequired, health, release }, { status: attentionRequired ? 503 : 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
