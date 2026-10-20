import { accountClient } from '@/lib/auth/server';
import { readPasswordUpdate } from '@/lib/auth/password';
import { ACCOUNT_RESET_PROOF_REQUIRED } from '@/lib/auth/copy';
import { clearRecoveryProof, hasRecoveryProof } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, clientAddress, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now. You can keep editing in this browser.');
    const { password } = readPasswordUpdate(await readJson(request));
    const client = await accountClient();
    const { data, error: sessionError } = await client.auth.getUser();
    if (sessionError || !data.user) throw new HttpError(401, ACCOUNT_RESET_PROOF_REQUIRED);
    const limitMessage = 'Too many reset attempts. Please wait a few minutes and try again.';
    await assertRateLimit('auth-ip:' + clientAddress(request), 20, 15 * 60 * 1000, limitMessage);
    await assertRateLimit('auth-user:' + data.user.id, 8, 15 * 60 * 1000, limitMessage);
    if (!(await hasRecoveryProof(data.user.id))) throw new HttpError(401, ACCOUNT_RESET_PROOF_REQUIRED);
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new HttpError(503, 'Your password could not be updated. Request a new reset link and try again.');
    await client.auth.signOut({ scope: 'others' });
    await clearRecoveryProof();
    return privateJson({ success: true }, request);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && (error.message.startsWith('Enter') || error.message.startsWith('The passwords') || error.message.startsWith('Use a password'))) {
      return apiError(new HttpError(400, error.message));
    }
    return apiError(error);
  }
}
