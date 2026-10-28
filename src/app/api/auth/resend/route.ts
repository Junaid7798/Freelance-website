import { privilegedDataClient, publicDataClient } from '@/lib/auth/server';
import { readResetEmail, resetEmailRateLimitKey } from '@/lib/auth/password';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend, siteOrigin } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';
import { sendResend } from '@/lib/server/mail/send';
import { authSignupReady } from '@/lib/auth/readiness';
import { padAuthRequestDuration } from '@/lib/auth/resetTiming';

const ACCEPTED = { success: true, message: 'Check your email for the next step.' } as const;

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now.');
    const body = await readJson(request);
    const email = readResetEmail(body);
    if (!authSignupReady()) throw new HttpError(503, 'Email sign-up is temporarily unavailable.');
    const next = safeAuthReturn(body && typeof body === 'object' && 'next' in body ? body.next : null);
    const bucket = resetEmailRateLimitKey(body);
    const message = 'Too many sign-up attempts. Please wait a few minutes and try again.';
    await assertAuthRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, message);
    await assertAuthRateLimit('auth-email:' + bucket, 8, 15 * 60 * 1000, message);
    const service = privilegedDataClient();
    const { data, error } = await service.rpc('auth_email_state', { p_email: email });
    if (error || !['new', 'unconfirmed', 'confirmed'].includes(String(data))) throw new HttpError(503, 'Email sign-up is temporarily unavailable.');
    try {
      if (data === 'unconfirmed') {
        const redirectTo = `${siteOrigin()}/account/confirm?next=${encodeURIComponent(next)}`;
        const { error: resendError } = await publicDataClient().auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } });
        if (resendError) throw resendError;
      } else if (data === 'confirmed') {
        const signInUrl = new URL('/account', siteOrigin());
        if (next !== '/account') signInUrl.searchParams.set('next', next);
        await sendResend({ to: email, idempotencyKey: `auth-signin-reminder:${email}:${new Date().toISOString().slice(0, 10)}`, subject: 'Sign in to Flought', text: `If you have a Flought account, sign in at ${signInUrl.toString()}. If you forgot your password, use “Forgot password” on the account page.` });
      }
    } catch {
      console.error(JSON.stringify({ scope: 'auth-resend', delivery: 'failed' }));
    }
    await padAuthRequestDuration(started);
    return privateJson(ACCEPTED, request, undefined, 202);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && error.message.startsWith('Enter')) return apiError(new HttpError(400, error.message));
    return apiError(error);
  }
}
