import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend } from '@/lib/server/config';
import { apiError, HttpError, privateJson } from '@/lib/server/http';
import { liveCheckoutOpen } from '@/lib/billing/liveCheckout';
import { checkoutConfig, uuid } from '@/lib/server/billing/catalog';
import { BillingStore } from '@/lib/server/billing/store';

export async function GET(request: Request): Promise<Response> {
  try {
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account billing is unavailable.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    const query = new URL(request.url).searchParams;
    const store = new BillingStore();
    const given = query.has('profileId') ? uuid(query.get('profileId'), 'profile') : await store.ownedProfile(user.id, query.get('handle') || '');
    const state = await store.accountState(user.id, await store.billingProfileId(user.id, given));
    let checkoutAvailable = false;
    try { checkoutAvailable = checkoutConfig().environment === state.billingEnvironment; }
    catch (error) { if (!(error instanceof HttpError) || error.status !== 503) throw error; }
    return privateJson({ profileId: state.profileId, plan: state.plan, validUntil: state.validUntil, checkoutStatus: state.checkoutStatus,
      checkoutAvailable, liveCheckout: liveCheckoutOpen(), founderRemaining: state.founderRemaining }, request);
  } catch (error) { return apiError(error); }
}
