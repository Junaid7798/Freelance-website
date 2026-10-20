import { accountClient, privilegedDataClient } from '@/lib/auth/server';
import { passwordAuthFailure, readPasswordCredentials } from '@/lib/auth/password';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    const credentials = readPasswordCredentials(await readJson(request));
    const limitMessage = 'Too many sign-up attempts. Please wait a few minutes and try again.';
    await assertRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, limitMessage);
    await assertRateLimit('auth-email:' + credentials.email, 8, 15 * 60 * 1000, limitMessage);
    const created = await privilegedDataClient().auth.admin.createUser({ ...credentials, email_confirm: true });
    if (created.error) {
      const failure = passwordAuthFailure(created.error.code || '', created.error.message, 'The account could not be created. Please try again.');
      throw new HttpError(failure.status, failure.message);
    }
    const signedIn = await (await accountClient()).auth.signInWithPassword(credentials);
    if (signedIn.error) throw new HttpError(503, 'The account was created. Sign in with the same email and password.');
    return privateJson({ success: true }, request);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && (error.message.startsWith('Enter') || error.message.startsWith('Use a password'))) {
      return apiError(new HttpError(400, error.message));
    }
    return apiError(error);
  }
}
