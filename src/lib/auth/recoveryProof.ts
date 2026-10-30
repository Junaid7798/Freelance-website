import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { privilegedDataClient } from './server';
import { requestIsSecure } from '../server/http';

export const RECOVERY_PROOF_COOKIE = 'flought_recovery_proof';
export const RECOVERY_PROOF_TTL_SECONDS = 15 * 60;
export type RecoveryStage = 'issued' | 'rotating' | 'password_rotated' | 'sessions_revoked' | 'complete' | 'rotation_uncertain';
export type RecoveryPurpose = 'password_recovery' | 'legacy_upgrade' | 'password_change';
export interface RecoveryChallenge { accepted: boolean; operation_id: string; stage: RecoveryStage; expires_at: string }

export function recoveryNonceHash(nonce: string): string {
  return createHash('sha256').update(nonce, 'utf8').digest('hex');
}

export function sessionIdFromAccessToken(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const claims: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!claims || typeof claims !== 'object' || !('session_id' in claims) || typeof claims.session_id !== 'string') return null;
    return /^[0-9a-f-]{36}$/i.test(claims.session_id) ? claims.session_id : null;
  } catch { return null; }
}

export async function issueRecoveryProof(userId: string, email: string, sessionId: string, request: Request, purpose: RecoveryPurpose = 'password_recovery'): Promise<void> {
  const nonce = randomBytes(32).toString('base64url');
  const service = privilegedDataClient();
  const active = await service.rpc('auth_session_is_active', { p_user_id: userId, p_session_id: sessionId });
  if (active.error || active.data !== true) throw new Error('Recovery session is no longer active.');
  const { data, error } = await service.rpc('begin_account_recovery', {
    p_nonce_hash: recoveryNonceHash(nonce), p_user_id: userId, p_session_id: sessionId,
    p_purpose: purpose, p_email: email.trim().toLowerCase(),
  });
  const candidate: unknown = Array.isArray(data) ? data[0] : null;
  const row = candidate && typeof candidate === 'object' ? candidate as Record<string, unknown> : null;
  if (error || !row || typeof row.operation_id !== 'string') throw new Error('Recovery proof could not be stored.');
  (await cookies()).set(RECOVERY_PROOF_COOKIE, nonce, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: RECOVERY_PROOF_TTL_SECONDS,
    secure: requestIsSecure(request),
  });
}

export async function consumeRecoveryProof(userId: string, email: string, sessionId: string, purpose: RecoveryPurpose = 'password_recovery'): Promise<RecoveryChallenge | null> {
  const nonce = (await cookies()).get(RECOVERY_PROOF_COOKIE)?.value;
  if (!nonce || nonce.length > 128) return null;
  const service = privilegedDataClient();
  const active = await service.rpc('auth_session_is_active', { p_user_id: userId, p_session_id: sessionId });
  if (active.error) throw new Error('Recovery session could not be checked.');
  if (active.data !== true) return null;
  const { data, error } = await service.rpc('consume_account_recovery', {
    p_nonce_hash: recoveryNonceHash(nonce), p_user_id: userId, p_session_id: sessionId,
    p_purpose: purpose, p_email: email.trim().toLowerCase(),
  });
  if (error) throw new Error('Recovery proof could not be checked.');
  if (!Array.isArray(data) || !data[0]) return null;
  const row = data[0] as Record<string, unknown>;
  if (typeof row.operation_id !== 'string' || typeof row.expires_at !== 'string' || typeof row.stage !== 'string') return null;
  if (!['issued', 'rotating', 'password_rotated', 'sessions_revoked', 'complete', 'rotation_uncertain'].includes(row.stage)) return null;
  return { accepted: row.accepted === true, operation_id: row.operation_id, stage: row.stage as RecoveryStage, expires_at: row.expires_at };
}

export async function beginAndConsumeRecoveryProof(userId: string, email: string, sessionId: string, request: Request, purpose: RecoveryPurpose): Promise<RecoveryChallenge> {
  const nonce = randomBytes(32).toString('base64url');
  const service = privilegedDataClient();
  const active = await service.rpc('auth_session_is_active', { p_user_id: userId, p_session_id: sessionId });
  if (active.error || active.data !== true) throw new Error('Password change session is no longer active.');
  const binding = { p_nonce_hash: recoveryNonceHash(nonce), p_user_id: userId, p_session_id: sessionId, p_purpose: purpose, p_email: email.trim().toLowerCase() };
  const created = await service.rpc('begin_account_recovery', binding);
  const candidate: unknown = Array.isArray(created.data) ? created.data[0] : null;
  const row = candidate && typeof candidate === 'object' ? candidate as Record<string, unknown> : null;
  if (created.error || !row || typeof row.operation_id !== 'string') throw new Error('Password change could not be started.');
  (await cookies()).set(RECOVERY_PROOF_COOKIE, nonce, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: RECOVERY_PROOF_TTL_SECONDS, secure: requestIsSecure(request) });
  const consumed = await service.rpc('consume_account_recovery', binding);
  if (consumed.error || !Array.isArray(consumed.data) || !consumed.data[0]) throw new Error('Password change could not continue.');
  const result = consumed.data[0] as Record<string, unknown>;
  if (result.accepted !== true || result.operation_id !== row.operation_id || typeof result.stage !== 'string' || typeof result.expires_at !== 'string') throw new Error('Password change could not continue.');
  if (!['rotating', 'password_rotated', 'sessions_revoked', 'complete'].includes(result.stage)) throw new Error('Password change could not continue.');
  return { accepted: true, operation_id: row.operation_id, stage: result.stage as RecoveryStage, expires_at: result.expires_at };
}

export async function advanceRecoveryProof(operationId: string, stage: RecoveryStage): Promise<boolean> {
  const { data, error } = await privilegedDataClient().rpc('advance_account_recovery', { p_operation_id: operationId, p_stage: stage });
  return !error && data === stage;
}

export async function clearRecoveryProof(): Promise<void> {
  (await cookies()).delete(RECOVERY_PROOF_COOKIE);
}

export async function hasRecoveryProof(): Promise<boolean> {
  const nonce = (await cookies()).get(RECOVERY_PROOF_COOKIE)?.value;
  return typeof nonce === 'string' && nonce.length >= 32 && nonce.length <= 128;
}
