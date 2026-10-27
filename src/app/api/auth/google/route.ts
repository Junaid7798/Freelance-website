import { accountClient } from '@/lib/auth/server';
import { googleAuthEnabled } from '@/lib/auth/google';
import { clearGoogleFlow, issueGoogleFlow } from '@/lib/auth/googleFlow';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend, siteOrigin } from '@/lib/server/config';
import { apiError, assertSameOrigin } from '@/lib/server/http';
import { connection } from 'next/server';

function unavailable(): Response {
  return Response.redirect(new URL('/account?authError=google-unavailable', siteOrigin()), 303);
}

export async function GET(request: Request): Promise<Response> {
  await connection();
  try { assertSameOrigin(request); } catch (error) { return apiError(error); }
  if (dataBackend() !== 'supabase' || !(await googleAuthEnabled())) return unavailable();
  try {
    const next = safeAuthReturn(new URL(request.url).searchParams.get('next'));
    const redirectTo = `${siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`;
    await issueGoogleFlow(next, request);
    const { data, error } = await (await accountClient()).auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, scopes: 'openid email profile', skipBrowserRedirect: true },
    });
    if (error || !data.url) {
      await clearGoogleFlow();
      return unavailable();
    }
    return Response.redirect(data.url, 303);
  } catch {
    await clearGoogleFlow();
    return unavailable();
  }
}
