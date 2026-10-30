import { privilegedDataClient, publicDataClient } from '@/lib/auth/server';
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
    const redirectTo = `${publicSiteOrigin()}/account/confirm?next=${encodeURIComponent(next)}`;
    try {
      if (data === 'new') {
        const generated = await service.auth.admin.generateLink({ type: 'signup', email: credentials.email, password: credentials.password, options: { redirectTo } });
        if (generated.error) throw generated.error;
        const confirmUrl = new URL('/account/confirm', publicSiteOrigin());
        confirmUrl.searchParams.set('token_hash', generated.data.properties.hashed_token);
        confirmUrl.searchParams.set('type', 'signup');
        confirmUrl.searchParams.set('next', next);
        await sendResend({ to: credentials.email, idempotencyKey: `auth-signup:${generated.data.user.id}:${generated.data.properties.hashed_token}`, ...accountEmail('signup', confirmUrl.toString()) });
      } else if (data === 'unconfirmed') {
        const { error: resendError } = await publicDataClient().auth.resend({ type: 'signup', email: credentials.email, options: { emailRedirectTo: redirectTo } });
        if (resendError) throw resendError;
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
