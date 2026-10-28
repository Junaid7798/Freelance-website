import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { assertWritesEnabled, dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { providerConfig, uuid } from '@/lib/server/billing/catalog';
import { DodoProvider } from '@/lib/server/billing/provider';
import { BillingStore } from '@/lib/server/billing/store';
import { object, string } from '@/lib/server/billing/values';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const config = providerConfig();
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account billing is unavailable.');
    const user = await verifiedAccount(await accountClient(), true);
    if (!user) throw new HttpError(401, 'Sign in to continue.');
    if (!user.confirmed) throw new HttpError(403, 'Secure your account before changing billing details.');
    const input = object(await readJson(request));
    const store = new BillingStore();
    const state = await store.accountState(user.id, await store.billingProfileId(user.id, uuid(input.profileId, 'profile')));
    if (!state.customer) throw new HttpError(409, 'Billing management becomes available after a verified payment.');
    return privateJson({ url: await new DodoProvider(config).portal(string(state.customer)) }, request);
  } catch (error) { return apiError(error); }
}
