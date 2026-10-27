import { accountClient, privilegedDataClient, verifiedAccount } from '@/lib/auth/server';
import { dataBackend, assertWritesEnabled } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, ownerSession, privateJson } from '@/lib/server/http';

async function claimContext(request: Request): Promise<{ userId: string; hash: string; fresh: boolean }> {
  if (dataBackend() !== 'supabase') throw new HttpError(503, 'Account transfers are unavailable right now.');
  const user = await verifiedAccount(await accountClient());
  if (!user) throw new HttpError(401, 'Sign in to continue.');
  if (!user.confirmed) throw new HttpError(403, 'Secure your account before transferring browser pages.');
  const session = ownerSession(request);
  return { userId: user.id, hash: session.owner, fresh: session.fresh };
}

export async function GET(request: Request): Promise<Response> {
  try {
    const context = await claimContext(request);
    if (context.fresh) return privateJson({ profiles: [], assetCount: 0, alreadyClaimed: false }, request);
    const { data, error } = await privilegedDataClient().rpc('preview_legacy_claim', { p_user_id: context.userId, p_legacy_hash: context.hash });
    if (error) throw new HttpError(403, 'These browser pages cannot be transferred to this account.');
    return privateJson(data, request);
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    const context = await claimContext(request);
    if (context.fresh) throw new HttpError(403, 'Open this action in the browser that owns your existing pages.');
    const { data, error } = await privilegedDataClient().rpc('claim_legacy_profiles', { p_user_id: context.userId, p_legacy_hash: context.hash });
    if (error) throw new HttpError(error.code === '23505' ? 409 : 403, 'Could not transfer these pages. They may already belong to an account.');
    return privateJson(data, request);
  } catch (error) { return apiError(error); }
}
