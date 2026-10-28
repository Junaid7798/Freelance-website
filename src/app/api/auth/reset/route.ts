import { accountClient, privilegedDataClient, verifiedAccount } from '@/lib/auth/server';
import { readResetEmail, resetEmailRateLimitKey } from '@/lib/auth/password';
import { ACCOUNT_RESET_REQUEST_SUCCESS } from '@/lib/auth/copy';
import { padResetRequestDuration } from '@/lib/auth/resetTiming';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';
import { publicSiteOrigin } from '@/lib/urlSafety';
import { sendResend } from '@/lib/server/mail/send';
import { authMailReady } from '@/lib/auth/readiness';

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    if (!authMailReady()) throw new HttpError(503, 'Password recovery email is temporarily unavailable.');
    const body = await readJson(request);
    const secureAccount = body && typeof body === 'object' && 'secureAccount' in body && body.secureAccount === true;
    const limitMessage = 'Too many reset attempts. Please wait a few minutes and try again.';
    await assertAuthRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, limitMessage);
    let email: string | null = null;
    if (secureAccount) {
      const account = await verifiedAccount(await accountClient(), false);
      if (!account) throw new HttpError(401, 'Sign in to secure this account.');
      if (!account.accessAllowed || !account.needsReverification) throw new HttpError(403, 'This account does not need the legacy security upgrade.');
      email = account.email.trim().toLowerCase();
    } else {
      try { email = readResetEmail(body); } catch { email = null; }
    }
    const emailBucket = email || resetEmailRateLimitKey(body);
    await assertAuthRateLimit('auth-email:' + emailBucket, 8, 15 * 60 * 1000, limitMessage);
    if (email) {
      const redirectTo = `${publicSiteOrigin()}/account/reset`;
      const generated = await privilegedDataClient().auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo } });
      if (generated.error) throw generated.error;
      const confirmUrl = new URL('/account/confirm', publicSiteOrigin());
      confirmUrl.searchParams.set('token_hash', generated.data.properties.hashed_token);
      confirmUrl.searchParams.set('type', 'recovery');
      confirmUrl.searchParams.set('next', '/account/reset');
      await sendResend({ to: email, idempotencyKey: `auth-recovery:${generated.data.user.id}:${generated.data.properties.hashed_token}`, subject: 'Reset your Flought password', text: `Use this link to verify your email and choose a new password: ${confirmUrl.toString()}\n\nIf you did not request this, you can ignore this message.` });
    }
    await padResetRequestDuration(started);
    return privateJson({ success: true, message: ACCOUNT_RESET_REQUEST_SUCCESS }, request);
  } catch (error) {
    if (error instanceof HttpError && [401, 403, 429, 503].includes(error.status)) return apiError(error);
    console.error(JSON.stringify({ scope: 'auth-recovery', delivery: 'failed' }));
    await padResetRequestDuration(started);
    return privateJson({ success: true, message: ACCOUNT_RESET_REQUEST_SUCCESS }, request);
  }
}
