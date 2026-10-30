import { accountClient, verifiedAccount } from '@/lib/auth/server';
import { readPasswordChange } from '@/lib/auth/password';
import { assertAuthIpLimit } from '@/lib/auth/authLimits';
import { advanceRecoveryProof, beginAndConsumeRecoveryProof, clearRecoveryProof, consumeRecoveryProof, hasRecoveryProof, sessionIdFromAccessToken, type RecoveryChallenge } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now.');
    const input = await readJson(request);
    const client = await accountClient();
    const account = await verifiedAccount(client);
    if (!account) throw new HttpError(401, 'Sign in to continue.');
    if (!account.confirmed || account.needsReverification) throw new HttpError(403, 'Use the email recovery flow to secure this account first.');
    const limitMessage = 'Too many password changes. Please wait and try again.';
    await assertAuthIpLimit(request, 'password-change', limitMessage);
    await assertAuthRateLimit('auth-user:' + account.id, 5, 15 * 60 * 1000, limitMessage);
    let challenge: RecoveryChallenge | null;
    if (await hasRecoveryProof()) {
      const { data: session } = await client.auth.getSession();
      const sessionId = session.session?.access_token ? sessionIdFromAccessToken(session.session.access_token) : null;
      if (!sessionId) throw new HttpError(401, 'Sign in again before changing your password.');
      challenge = await consumeRecoveryProof(account.id, account.email, sessionId, 'password_change');
      if (!challenge) throw new HttpError(401, 'Sign in and confirm your current password before changing it.');
      if (!challenge.accepted && ['rotating', 'rotation_uncertain'].includes(challenge.stage)) throw new HttpError(409, 'This password change needs a new sign-in before it can continue.');
    } else {
      const { currentPassword, password } = readPasswordChange(input, account.email);
      const { error } = await client.auth.signInWithPassword({ email: account.email, password: currentPassword });
      if (error) throw new HttpError(401, 'Your current password does not match.');
      const { data: current } = await client.auth.getUser();
      const { data: sessionData } = await client.auth.getSession();
      const sessionId = sessionData.session?.access_token ? sessionIdFromAccessToken(sessionData.session.access_token) : null;
      if (!sessionId || current.user?.id !== account.id) throw new HttpError(401, 'Sign in again before changing your password.');
      challenge = await beginAndConsumeRecoveryProof(account.id, account.email, sessionId, request, 'password_change');
      if (challenge.stage === 'rotating') {
        const { error: updateError } = await client.auth.updateUser({ password });
        if (updateError) {
          await advanceRecoveryProof(challenge.operation_id, 'rotation_uncertain');
          throw new HttpError(503, 'The password update could not be confirmed. Sign in again before retrying.');
        }
        if (!(await advanceRecoveryProof(challenge.operation_id, 'password_rotated'))) throw new HttpError(503, 'The password changed, but security checks could not finish. Retry to continue.');
        challenge.stage = 'password_rotated';
      }
    }
    if (!challenge) throw new HttpError(401, 'Sign in and confirm your current password before changing it.');
    if (challenge.stage === 'password_rotated') {
      const { error } = await client.auth.signOut({ scope: 'others' });
      if (error) throw new HttpError(503, 'Your password changed, but other sessions could not be signed out. Retry to continue.');
      if (!(await advanceRecoveryProof(challenge.operation_id, 'sessions_revoked'))) throw new HttpError(503, 'Your password changed, but security checks could not finish. Retry to continue.');
      challenge.stage = 'sessions_revoked';
    }
    if (challenge.stage === 'sessions_revoked' && !(await advanceRecoveryProof(challenge.operation_id, 'complete'))) throw new HttpError(503, 'Your password changed, but security checks could not finish. Retry to continue.');
    if (challenge.stage !== 'complete' && challenge.stage !== 'sessions_revoked') throw new HttpError(409, 'This password change cannot continue.');
    await clearRecoveryProof();
    return privateJson({ success: true }, request);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && (error.message.startsWith('Enter') || error.message.startsWith('The passwords') || error.message.startsWith('Use a password'))) return apiError(new HttpError(400, error.message));
    return apiError(error);
  }
}
