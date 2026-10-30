import type { EmailOtpType } from '@supabase/supabase-js';
import { accountClient, privilegedDataClient } from '@/lib/auth/server';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { assertAuthIpLimit } from '@/lib/auth/authLimits';
import { accountTrust } from '@/lib/auth/trust';
import { accountRequiresUpgrade } from '@/lib/auth/trustServer';
import { issueRecoveryProof, sessionIdFromAccessToken } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';

const ALLOWED_TYPES = new Set<EmailOtpType>(['signup', 'magiclink', 'email', 'recovery']);

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Email confirmation is unavailable right now.');
    const body = await readJson(request);
    if (!body || typeof body !== 'object') throw new HttpError(400, 'That confirmation link is invalid.');
    const value = body as Record<string, unknown>;
    if (typeof value.token_hash !== 'string' || value.token_hash.length > 512 || typeof value.type !== 'string' || !ALLOWED_TYPES.has(value.type as EmailOtpType)) throw new HttpError(400, 'That confirmation link is invalid.');
    const limitMessage = 'Too many confirmation attempts. Request a new email and try again.';
    await assertAuthIpLimit(request, 'confirm', limitMessage);
    await assertAuthRateLimit('auth-token:' + value.token_hash, 5, 15 * 60 * 1000, limitMessage);
    const client = await accountClient();
    const { data, error } = await client.auth.verifyOtp({ token_hash: value.token_hash, type: value.type as EmailOtpType });
    if (error || !data.session?.user || !data.session.access_token) throw new HttpError(400, 'That confirmation link expired or was already used. Request another email.');
    const user = data.session.user;
    const email = user.email?.trim().toLowerCase();
    if (!email) throw new HttpError(400, 'That confirmation link is invalid.');
    const next = safeAuthReturn(value.next);
    if (value.type === 'recovery') {
      const sessionId = sessionIdFromAccessToken(data.session.access_token);
      if (!sessionId) throw new HttpError(503, 'Account recovery could not be started. Request a new link.');
      await issueRecoveryProof(user.id, email, sessionId, request);
      return privateJson({ success: true, next: '/account/reset', recovery: true }, request);
    }
    if (value.type === 'magiclink' && accountTrust(user).confirmed) {
      // A magic-link token exists only to confirm an unconfirmed account; it never signs in one that is already verified.
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) throw new HttpError(503, 'That confirmation link could not be used. Sign out and sign in again.');
      throw new HttpError(400, 'That confirmation link expired or was already used. Request another email.');
    }
    if (await accountRequiresUpgrade(user)) {
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) throw new HttpError(503, 'This account needs password recovery before it can be secured. Sign in and request a recovery email.');
      return privateJson({ success: true, next: '/account', needsReverification: true }, request);
    }
    const service = privilegedDataClient();
    const { data: latest, error: latestError } = await service.auth.admin.getUserById(user.id);
    if (latestError || !latest.user) throw new HttpError(503, 'Your email is confirmed, but account setup could not finish. Sign in and retry.');
    const currentEmail = latest.user.email?.trim().toLowerCase();
    if (!currentEmail || currentEmail !== email) {
      const { error: signOutError } = await client.auth.signOut({ scope: 'local' });
      if (signOutError) throw new HttpError(503, 'This email changed after the link was sent. Sign out and request a new confirmation email.');
      throw new HttpError(409, 'This email changed after the link was sent. Request a new confirmation email.');
    }
    const oldRecord = latest.user.app_metadata.flought_auth;
    const legacyAccess = Boolean(oldRecord && typeof oldRecord === 'object' && 'legacy_access' in oldRecord && oldRecord.legacy_access === true);
    const { error: metadataError } = await service.auth.admin.updateUserById(user.id, {
      app_metadata: { ...latest.user.app_metadata, flought_auth: { version: 1, legacy_access: legacyAccess, verified_email: currentEmail, verified_at: new Date().toISOString(), credential_secured: true, needs_reverification: false } },
    });
    if (metadataError) throw new HttpError(503, 'Your email is confirmed, but account setup could not finish. Sign in and retry.');
    return privateJson({ success: true, next }, request);
  } catch (error) { return apiError(error); }
}
