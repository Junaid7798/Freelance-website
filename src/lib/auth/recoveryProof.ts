import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { supabaseSecret } from '../server/config';
import { requestIsSecure } from '../server/http';

export const RECOVERY_PROOF_COOKIE = 'flought_recovery_proof';
export const RECOVERY_PROOF_PURPOSE = 'flought:recovery-proof:v1';
const TTL_SECONDS = 15 * 60;

function proofKey(): Buffer {
  return createHmac('sha256', supabaseSecret()).update(RECOVERY_PROOF_PURPOSE).digest();
}

function macInput(payload: string): string {
  return `${RECOVERY_PROOF_PURPOSE}\0${payload}`;
}

function signPayload(payload: string): string {
  return createHmac('sha256', proofKey()).update(macInput(payload)).digest('base64url');
}

export function buildRecoveryProofToken(userId: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const payload = `${userId}.${nowSec + TTL_SECONDS}`;
  return `${payload}.${signPayload(payload)}`;
}

export function verifyRecoveryProofToken(token: string | null | undefined, userId: string, nowSec = Math.floor(Date.now() / 1000)): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [subject, expiry, signature] = parts;
  if (subject !== userId || !/^\d+$/.test(expiry) || !signature) return false;
  if (Number(expiry) < nowSec) return false;
  const payload = `${subject}.${expiry}`;
  const expected = signPayload(payload);
  try {
    const left = Buffer.from(signature);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

export async function setRecoveryProof(userId: string, request: Request): Promise<void> {
  const store = await cookies();
  const secure = requestIsSecure(request);
  store.set(RECOVERY_PROOF_COOKIE, buildRecoveryProofToken(userId), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: TTL_SECONDS, secure,
  });
}

export async function readRecoveryProofFromRequest(): Promise<string | undefined> {
  return (await cookies()).get(RECOVERY_PROOF_COOKIE)?.value;
}

export async function hasRecoveryProof(userId: string): Promise<boolean> {
  return verifyRecoveryProofToken(await readRecoveryProofFromRequest(), userId);
}

export async function clearRecoveryProof(): Promise<void> {
  (await cookies()).delete(RECOVERY_PROOF_COOKIE);
}
