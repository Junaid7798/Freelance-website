import { dataBackend } from '@/lib/server/config';
import { apiError, HttpError } from '@/lib/server/http';
import { providerConfig } from '@/lib/server/billing/catalog';
import { receiveWebhook } from '@/lib/server/billing/inbox';
import { BillingStore } from '@/lib/server/billing/store';

export const runtime = 'nodejs';
export async function POST(request: Request): Promise<Response> {
  try {
    const config = providerConfig();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Billing storage is unavailable.');
    await receiveWebhook(request, config.webhookSecret, new BillingStore());
    return Response.json({ received: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
