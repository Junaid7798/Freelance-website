import { accountClient, privilegedDataClient } from '@/lib/auth/server';
import { isRejectedPasswordError, isSamePasswordError, passwordPolicyError, readPasswordUpdate } from '@/lib/auth/password';
import { assertAuthIpLimit } from '@/lib/auth/authLimits';
import { ACCOUNT_RESET_PROOF_REQUIRED } from '@/lib/auth/copy';
import { accountRequiresUpgrade } from '@/lib/auth/trustServer';
import { advanceRecoveryProof, clearRecoveryProof, consumeRecoveryProof, sessionIdFromAccessToken } from '@/lib/auth/recoveryProof';
import { dataBackend } from '@/lib/server/config';
import { apiError, assertSameOrigin, HttpError, privateJson, readJson } from '@/lib/server/http';
import { assertAuthRateLimit } from '@/lib/server/limits';

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    if (dataBackend() !== 'supabase') throw new HttpError(503, 'Sign-in is unavailable right now.');
    const { password } = readPasswordUpdate(await readJson(request));
    const client = await accountClient();
    const { data: userData, error: sessionError } = await client.auth.getUser();
    const { data: sessionData } = await client.auth.getSession();
    const user = userData.user;
    const sessionId = sessionData.session?.access_token ? sessionIdFromAccessToken(sessionData.session.access_token) : null;
    if (sessionError || !user || !user.email || !sessionId) throw new HttpError(401, ACCOUNT_RESET_PROOF_REQUIRED);
    const emailProblem = passwordPolicyError(password, user.email);
    if (emailProblem) throw new HttpError(400, emailProblem);
    const message = 'Too many reset attempts. Please wait a few minutes and try again.';
    await assertAuthIpLimit(request, 'reset-confirm', message);
    await assertAuthRateLimit('auth-user:' + user.id, 8, 15 * 60 * 1000, message);
    const challenge = await consumeRecoveryProof(user.id, user.email, sessionId);
    if (!challenge) throw new HttpError(401, ACCOUNT_RESET_PROOF_REQUIRED);
    if (!challenge.accepted && ['rotating', 'rotation_uncertain'].includes(challenge.stage)) throw new HttpError(409, 'Password recovery needs a new email link. Request a new reset link and try again.');
    if (challenge.stage === 'rotating') {
      const { error } = await client.auth.updateUser({ password });
      if (error) {
        // The provider refused the password itself (same as the current one, or too weak): nothing changed, so reopen
        // the proof and let the person try another password with the same link.
        if (isRejectedPasswordError(error)) {
          if (await advanceRecoveryProof(challenge.operation_id, 'issued')) {
            throw new HttpError(422, isSamePasswordError(error)
              ? 'Your new password must be different from your current one. Choose another password.'
              : 'That password was not accepted. Choose a longer password you have not used before.');
          }
        }
        await advanceRecoveryProof(challenge.operation_id, 'rotation_uncertain');
        throw new HttpError(503, 'The password update could not be confirmed. Request a new reset link before trying again.');
      }
      if (!(await advanceRecoveryProof(challenge.operation_id, 'password_rotated'))) throw new HttpError(503, 'The password changed, but recovery could not continue. Retry this step or sign in again.');
      challenge.stage = 'password_rotated';
    }
    if (challenge.stage === 'password_rotated') {
      const { error } = await client.auth.signOut({ scope: 'others' });
      if (error) throw new HttpError(503, 'Your password changed, but other sessions could not be signed out. Retry to finish securing the account.');
      if (!(await advanceRecoveryProof(challenge.operation_id, 'sessions_revoked'))) throw new HttpError(503, 'Your password changed, but account security could not be saved. Retry to finish.');
      challenge.stage = 'sessions_revoked';
    }
    if (challenge.stage === 'sessions_revoked') {
      const service = privilegedDataClient();
      const { data: current, error: readError } = await service.auth.admin.getUserById(user.id);
      if (readError || !current.user) throw new HttpError(503, 'Your account is secured. Verification could not be saved yet; retry to finish.');
      const currentEmail = current.user.email?.trim().toLowerCase();
      const proofEmail = user.email.trim().toLowerCase();
      if (!currentEmail || currentEmail !== proofEmail) throw new HttpError(409, 'This email changed after the link was sent. Request a new reset link for the current email.');
      const oldRecord = current.user.app_metadata.flought_auth;
      const legacyAccess = Boolean(oldRecord && typeof oldRecord === 'object' && 'legacy_access' in oldRecord && oldRecord.legacy_access === true)
        || await accountRequiresUpgrade(current.user);
      const { error } = await service.auth.admin.updateUserById(user.id, { app_metadata: {
        ...current.user.app_metadata,
        flought_auth: { version: 1, legacy_access: legacyAccess, verified_email: currentEmail, verified_at: new Date().toISOString(), credential_secured: true, needs_reverification: false },
      } });
      if (error) throw new HttpError(503, 'Your account is secured. Verification could not be saved yet; retry to finish.');
      if (!(await advanceRecoveryProof(challenge.operation_id, 'complete'))) throw new HttpError(503, 'Your account is secured. Verification could not be finalized; retry to finish.');
      challenge.stage = 'complete';
    }
    if (challenge.stage !== 'complete') throw new HttpError(409, 'This recovery link cannot be used. Request a new reset link.');
    await clearRecoveryProof();
    return privateJson({ success: true }, request);
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError) && (error.message.startsWith('Enter') || error.message.startsWith('The passwords') || error.message.startsWith('Use a password'))) return apiError(new HttpError(400, error.message));
    return apiError(error);
  }
}
