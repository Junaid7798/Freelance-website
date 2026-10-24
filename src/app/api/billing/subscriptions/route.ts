import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, HttpError, privateJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { providerConfig } from '@/lib/server/billing/catalog';
import { accountSubscriptions, publicSubscription } from '@/lib/server/billing/subscriptions';
import { BillingStore } from '@/lib/server/billing/store';

// The signed-in account's paid subscriptions, for the account page. Empty when nothing is paid.
export async function GET(request: Request): Promise<Response> {
  try {
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account billing is unavailable.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    await assertRateLimit(`billing-read:${user.id}`, 60, 15 * 60 * 1000);
    let cancelAvailable = true;
    try { providerConfig(); } catch (error) { if (error instanceof HttpError && error.status === 503) cancelAvailable = false; else throw error; }
    const subscriptions = (await accountSubscriptions(new BillingStore(), user.id)).map(publicSubscription);
    return privateJson({ subscriptions, cancelAvailable }, request);
  } catch (error) { return apiError(error); }
}
