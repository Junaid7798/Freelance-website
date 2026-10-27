import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { safeAuthReturn } from './redirects';
import { supabaseSecret } from '../server/config';
import { requestIsSecure } from '../server/http';

export const GOOGLE_FLOW_COOKIE = 'flought_google_flow';
const FLOW_TTL_SECONDS = 10 * 60;

interface GoogleFlow { createdAt: number; nonce: string; next: string }

function sign(payload: string): string {
  return createHmac('sha256', supabaseSecret()).update(`flought:google-flow:v1\0${payload}`).digest('base64url');
}

function encodeFlow(flow: GoogleFlow): string {
  const payload = Buffer.from(JSON.stringify(flow)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function decodeFlow(token: string, nowSeconds: number): GoogleFlow | null {
  if (token.length > 2048) return null;
  const [payload, signature, ...extra] = token.split('.');
  if (!payload || !signature || extra.length) return null;
  const expected = sign(payload);
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;
  try {
    const value: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!value || typeof value !== 'object') return null;
    const flow = value as Partial<GoogleFlow>;
    if (!Number.isInteger(flow.createdAt) || typeof flow.nonce !== 'string' || !/^[a-f0-9]{32}$/.test(flow.nonce)) return null;
    if (typeof flow.next !== 'string' || safeAuthReturn(flow.next) !== flow.next) return null;
    if (flow.createdAt! > nowSeconds + 30 || nowSeconds - flow.createdAt! > FLOW_TTL_SECONDS) return null;
    return flow as GoogleFlow;
  } catch { return null; }
}

export async function issueGoogleFlow(next: unknown, request: Request): Promise<void> {
  const flow = { createdAt: Math.floor(Date.now() / 1000), nonce: randomBytes(16).toString('hex'), next: safeAuthReturn(next) };
  (await cookies()).set(GOOGLE_FLOW_COOKIE, encodeFlow(flow), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: FLOW_TTL_SECONDS,
    secure: requestIsSecure(request),
  });
}

export async function consumeGoogleFlow(): Promise<GoogleFlow | null> {
  const store = await cookies();
  const token = store.get(GOOGLE_FLOW_COOKIE)?.value;
  store.delete(GOOGLE_FLOW_COOKIE);
  return token ? decodeFlow(token, Math.floor(Date.now() / 1000)) : null;
}

export async function clearGoogleFlow(): Promise<void> {
  (await cookies()).delete(GOOGLE_FLOW_COOKIE);
}
