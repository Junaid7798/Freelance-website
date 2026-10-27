import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { liveCheckoutOpen } from '@/lib/billing/liveCheckout';
import { checkoutConfig, parseCheckoutInput } from '@/lib/server/billing/catalog';
import { createOwnedCheckout } from '@/lib/server/billing/checkout';
import { DodoProvider } from '@/lib/server/billing/provider';
import { BillingStore } from '@/lib/server/billing/store';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const config = checkoutConfig();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account billing is unavailable.');
    const client = await accountClient();
    const user = await verifiedAccount(client, true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    if (!user.confirmed) throw new HttpError(403, 'Secure your account before starting a new purchase.');
    if (!liveCheckoutOpen()) throw new HttpError(503, 'Checkout opens when live payments are turned on.');
    const input = parseCheckoutInput(await readJson(request), { accountId: user.id, idempotencyHeader: request.headers.get('Idempotency-Key') });
    const store = new BillingStore();
    const profileId = await store.billingProfileId(user.id, input.profileId);
    const result = await createOwnedCheckout({ ...input, profileId }, user, config, store, new DodoProvider(config));
    return privateJson(result, request, undefined, result.status === 'pending' ? 202 : 200);
  } catch (error) { return apiError(error); }
}
