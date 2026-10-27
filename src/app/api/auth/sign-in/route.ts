import { accountClient } from '@/lib/auth/server';
import { passwordAuthFailure, readPasswordCredentials } from '@/lib/auth/password';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    const credentials = readPasswordCredentials(await readJson(request));
    const limitMessage = 'Too many sign-in attempts. Please wait a few minutes and try again.';
    await assertAuthRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, limitMessage);
    await assertAuthRateLimit('auth-email:' + credentials.email, 8, 15 * 60 * 1000, limitMessage);
    const { error } = await (await accountClient()).auth.signInWithPassword(credentials);
    if (error) {
      const failure = passwordAuthFailure(error.code || '', error.message, 'Sign-in could not be completed. Please try again.');
      throw new HttpError(failure.status, failure.message);
    }
    return privateJson({ success: true }, request);
  } catch (error) {
    if (!(error instanceof HttpError) && error instanceof Error && (error.message.startsWith('Enter') || error.message.startsWith('Use a password'))) {
      return apiError(new HttpError(400, error.message));
    }
    return apiError(error);
  }
}
