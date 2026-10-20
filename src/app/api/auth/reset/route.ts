import { accountClient } from '@/lib/auth/server';
import { readResetEmail, resetEmailRateLimitKey } from '@/lib/auth/password';
import { ACCOUNT_RESET_REQUEST_SUCCESS } from '@/lib/auth/copy';
import { padResetRequestDuration } from '@/lib/auth/resetTiming';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { publicSiteOrigin } from '@/lib/urlSafety';

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    const body = await readJson(request);
    const emailBucket = resetEmailRateLimitKey(body);
    let email: string | null = null;
    try { email = readResetEmail(body); } catch { email = null; }
    const limitMessage = 'Too many reset attempts. Please wait a few minutes and try again.';
    await assertRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, limitMessage);
    await assertRateLimit('auth-email:' + emailBucket, 8, 15 * 60 * 1000, limitMessage);
    if (email) {
      const redirectTo = `${publicSiteOrigin()}/auth/callback?next=${encodeURIComponent('/account/reset')}`;
      await (await accountClient()).auth.resetPasswordForEmail(email, { redirectTo }).catch(() => undefined);
    }
    await padResetRequestDuration(started);
    return privateJson({ success: true, message: ACCOUNT_RESET_REQUEST_SUCCESS }, request);
  } catch (error) {
    if (error instanceof HttpError && [403, 429, 503].includes(error.status)) return apiError(error);
    await padResetRequestDuration(started);
    return privateJson({ success: true, message: ACCOUNT_RESET_REQUEST_SUCCESS }, request);
  }
}
