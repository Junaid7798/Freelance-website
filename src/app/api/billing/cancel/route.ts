import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { providerConfig, uuid } from '@/lib/server/billing/catalog';
import { DodoProvider } from '@/lib/server/billing/provider';
import { cancelAtPeriodEnd } from '@/lib/server/billing/subscriptions';
import { BillingStore } from '@/lib/server/billing/store';
import { object } from '@/lib/server/billing/values';

// The second click of the two-click cancel: the browser must send `confirm: true` after showing the end date.
export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const config = providerConfig();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account billing is unavailable.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    await assertRateLimit(`billing-cancel:${user.id}`, 6, 15 * 60 * 1000, 'Too many cancellation attempts. Please wait a few minutes.');
    const input = object(await readJson(request));
    if (input.confirm !== true) throw new HttpError(400, 'Confirm the cancellation to continue.');
    const store = new BillingStore();
    // The payer's own subscription list decides what can be cancelled; nothing else is reachable.
    const profileId = uuid(input.profileId, 'profile');
    return privateJson({ subscription: await cancelAtPeriodEnd(store, new DodoProvider(config), config.environment, user.id, profileId) }, request);
  } catch (error) { return apiError(error); }
}
