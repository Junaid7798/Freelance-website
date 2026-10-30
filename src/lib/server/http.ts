import { createHash, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';

const COOKIE = 'flought_owner';
const MAX_JSON_BYTES = 512_000;

export class HttpError extends Error {
  constructor(public status: number, message: string, public retryAfterSeconds?: number, public code?: string) { super(message); }
}

export function ownerSession(request: Request): { token: string; owner: string; fresh: boolean } {
  const value = request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const fresh = !value || !/^[a-f0-9]{64}$/.test(value);
  const token = fresh ? randomBytes(32).toString('hex') : value;
  return { token, owner: createHash('sha256').update(token).digest('hex'), fresh };
}

export function requestIsSecure(request: Request): boolean {
  if (new URL(request.url).protocol === 'https:') return true;
  if (process.env.TRUST_PROXY !== 'true') return false;
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return forwarded === 'https';
}

export function clientAddress(request: Request): string {
  const trustProxy = process.env.TRUST_PROXY === 'true';
  if (!trustProxy) return 'local';
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  // Vercel overwrites x-forwarded-for with the real client address but passes any client-supplied cf-connecting-ip through,
  // so on Vercel only the forwarded address is trusted; cf-connecting-ip is trusted where Cloudflare is the proxy.
  if (process.env.VERCEL === '1') return forwarded && isIP(forwarded) ? forwarded : 'local';
  const cloudflare = request.headers.get('cf-connecting-ip')?.trim();
  if (cloudflare && isIP(cloudflare)) return cloudflare;
  return forwarded && isIP(forwarded) ? forwarded : 'local';
}

export function requestCountry(request: Request): string | null {
  const country = request.headers.get('cf-ipcountry')?.trim().toUpperCase();
  return country && /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null;
}

export function privateJson(data: unknown, request: Request, token?: string, status = 200): Response {
  const headers = new Headers({ 'Cache-Control': 'private, no-store' });
  if (token) {
    const secure = requestIsSecure(request);
    headers.set('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? '; Secure' : ''}`);
  }
  return Response.json(data, { status, headers });
}

function sameOriginFailure(): never {
  throw new HttpError(403, 'Open this action from your Flought editor.');
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  const expected = new URL(request.url).origin;
  if (site === 'cross-site') sameOriginFailure();
  if (origin) {
    if (origin !== expected) sameOriginFailure();
    return;
  }
  if (site !== 'same-origin') sameOriginFailure();
}

export function assertTrackOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  const expected = new URL(request.url).origin;
  if (site === 'cross-site') sameOriginFailure();
  if (origin) {
    if (origin !== expected) sameOriginFailure();
    return;
  }
  if (site === 'same-origin') return;
  if (!origin && !site) {
    const referer = request.headers.get('referer');
    if (referer) {
      try {
        if (new URL(referer).origin === expected) return;
      } catch { /* invalid referer */ }
    }
  }
  sameOriginFailure();
}

export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Send a JSON request.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'A request body is required.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_JSON_BYTES) { await reader.cancel(); throw new HttpError(413, 'This profile is too large.'); }
      chunks.push(chunk.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'The request contains invalid JSON.');
  }
}

export function apiError(error: unknown): Response {
  if (error instanceof HttpError) {
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    if (error.retryAfterSeconds) headers.set('Retry-After', String(error.retryAfterSeconds));
    return Response.json({ error: error.message, ...(error.code ? { code: error.code, message: error.message } : {}) }, { status: error.status, headers });
  }
  console.error('Flought request failed:', error instanceof Error ? error.message : 'Unknown error');
  return Response.json({ error: 'Could not save your changes. Please retry.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}
