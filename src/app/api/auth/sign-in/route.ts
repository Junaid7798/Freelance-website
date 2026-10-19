import { accountClient } from '@/lib/auth/server';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { dataBackend, siteOrigin } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { isRecord } from '@/lib/handles';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    const body = await readJson(request);
    if (!isRecord(body) || typeof body.email !== 'string') throw new HttpError(400, 'Enter your email address.');
    const email = body.email.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    const callback = new URL('/auth/callback', siteOrigin());
    callback.searchParams.set('next', safeAuthReturn(body.next));
    const { error } = await (await accountClient()).auth.signInWithOtp({ email, options: { emailRedirectTo: callback.toString() } });
    if (error) throw new HttpError(503, 'Could not send a sign-in link. Please try again shortly.');
    return privateJson({ success: true, message: 'Check your email for a sign-in link.' }, request);
  } catch (error) { return apiError(error); }
}
