import { privilegedDataClient } from '@/lib/auth/server';
import { createConfirmEmailLink } from '@/lib/auth/confirmEmailLink';
import { readNewPasswordCredentials } from '@/lib/auth/password';
import { assertAuthIpLimit, assertEmailSendLimit } from '@/lib/auth/authLimits';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { publicSiteOrigin } from '@/lib/urlSafety';
import { sendResend } from '@/lib/server/mail/send';
import { accountEmail } from '@/lib/server/mail/accountEmail';
import { authSignupReady } from '@/lib/auth/readiness';
import { padAuthRequestDuration } from '@/lib/auth/resetTiming';

const ACCEPTED = { success: true, message: 'Check your email for the next step.' } as const;

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now.');
    const body = await readJson(request);
    const credentials = readNewPasswordCredentials(body);
    if (!authSignupReady()) throw new HttpError(503, 'Email sign-up is temporarily unavailable.');
    const message = 'Too many sign-up attempts. Please wait a few minutes and try again.';
    await assertAuthIpLimit(request, 'signup', message);
    await assertEmailSendLimit('signup', credentials.email, message);
    const next = safeAuthReturn(body && typeof body === 'object' && 'next' in body ? body.next : null);
    const service = privilegedDataClient();
    const { data, error } = await service.rpc('auth_email_state', { p_email: credentials.email });
    if (error || !['new', 'unconfirmed', 'confirmed'].includes(String(data))) throw new HttpError(503, 'Email sign-up is temporarily unavailable.');
    try {
      if (data === 'new' || data === 'unconfirmed') {
        // Both paths send the app's own branded email; Supabase's mailer (auth.resend) is never used.
        const link = await createConfirmEmailLink(service, data === 'new' ? { email: credentials.email, next, password: credentials.password } : { email: credentials.email, next });
        await sendResend({ to: credentials.email, idempotencyKey: `auth-signup:${link.userId}:${link.hashedToken}`, ...accountEmail('signup', link.url) });
      } else {
        const signInUrl = new URL('/account', publicSiteOrigin());
        if (next !== '/account') signInUrl.searchParams.set('next', next);
        await sendResend({ to: credentials.email, idempotencyKey: `auth-signin-reminder:${credentials.email}:${new Date().toISOString().slice(0, 10)}`, ...accountEmail('signin', signInUrl.toString()) });
      }
    } catch (error) {
      // Provider error code and status only (never the address or token), so a silent delivery failure can be diagnosed from the logs.
      const detail = error as { code?: unknown; status?: unknown };
      console.error(JSON.stringify({ scope: 'auth-sign-up', delivery: 'failed', code: typeof detail?.code === 'string' ? detail.code : undefined, status: typeof detail?.status === 'number' ? detail.status : undefined }));
    }
    await padAuthRequestDuration(started);
    return privateJson(ACCEPTED, request, undefined, 202);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && (error.message.startsWith('Enter') || error.message.startsWith('Use a password'))) return apiError(new HttpError(400, error.message));
    return apiError(error);
  }
}
