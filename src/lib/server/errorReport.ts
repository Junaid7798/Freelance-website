// Error reporting without an SDK. Next calls onRequestError (src/instrumentation.ts) for every uncaught server
// error. Each one is written to the logs as one scrubbed JSON line; when SENTRY_DSN is set it is also sent to Sentry as a
// minimal envelope over plain fetch. Nothing is sent without a DSN, and nothing here reaches a browser bundle.
//
// Privacy: only the error name, message and stack (scrubbed and truncated), the route pattern (never the real URL),
// the method and the deployment facts leave the server. Request headers, cookies, query strings, bodies, IPs, emails
// and the user agent are never read.
const MAX_MESSAGE = 500;
const MAX_STACK = 8192;
const SAMPLE_WINDOW_MS = 60_000;
const MAX_SEEN = 500;
const DEFAULT_TIMEOUT_MS = 2000;

export interface ParsedDsn { publicKey: string; host: string; projectId: string; envelopeUrl: string }

// https://<key>@<host>/<project>. A legacy ":secret" part is ignored; only the public key is used.
export function parseDsn(dsn: unknown): ParsedDsn | null {
  if (typeof dsn !== 'string') return null;
  let url: URL;
  try { url = new URL(dsn.trim()); } catch { return null; }
  const project = /^\/(\d+)\/?$/.exec(url.pathname);
  if (url.protocol !== 'https:' || !project || !/^[A-Za-z0-9]+$/.test(url.username)) return null;
  return { publicKey: url.username, host: url.host, projectId: project[1], envelopeUrl: `https://${url.host}/api/${project[1]}/envelope/` };
}

const BEARER = /\b(bearer)\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const URL_QUERY = /(https?:\/\/[^\s?#)]*)\?[^\s)]*/g;
const EMAIL = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]+/g;

// Removes anything that looks like a bearer token, JWT, URL query string or email address, then cuts to max characters.
// Cutting comes last so a truncation can never leave half of a secret behind.
export function scrub(text: unknown, max: number): string {
  if (typeof text !== 'string') return '';
  return text.replace(BEARER, '$1 [token]').replace(JWT, '[token]').replace(URL_QUERY, '$1').replace(EMAIL, '[email]').slice(0, max);
}

export interface ScrubbedError {
  name: string; message: string; stack: string; digest: string;
  route: string; method: string; routerKind: string; routeType: string;
  environment: string; release: string;
}
export interface ReportEnvironment { environment?: string; release?: string }
interface RequestInfo { method?: unknown }
interface ErrorContext { routePath?: unknown; routerKind?: unknown; routeType?: unknown }

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined;
}

export function buildEvent(error: unknown, request: RequestInfo | undefined, context: ErrorContext | undefined, env: ReportEnvironment): ScrubbedError {
  const rawMessage = typeof error === 'string' ? error : field(error, 'message');
  const name = scrub(field(error, 'name'), 100) || 'Error';
  return {
    name,
    message: scrub(rawMessage, MAX_MESSAGE) || 'Unknown error',
    stack: scrub(field(error, 'stack'), MAX_STACK),
    digest: scrub(field(error, 'digest'), 64),
    route: scrub(field(context, 'routePath'), 200),
    method: scrub(field(request, 'method'), 10).toUpperCase(),
    routerKind: scrub(field(context, 'routerKind'), 40),
    routeType: scrub(field(context, 'routeType'), 40),
    environment: scrub(env.environment, 40) || 'unknown',
    release: scrub(env.release, 40),
  };
}

function eventId(): string {
  let id = '';
  for (let index = 0; index < 32; index += 1) id += Math.floor(Math.random() * 16).toString(16);
  return id;
}

// A Sentry envelope: a header line, an item header line and the event, one JSON document per line.
export function buildEnvelope(event: ScrubbedError, dsn: ParsedDsn, options: { now?: Date; eventId?: string } = {}): string {
  const now = options.now ?? new Date();
  const id = options.eventId ?? eventId();
  const tags: Record<string, string> = {};
  for (const key of ['route', 'method', 'routerKind', 'routeType', 'digest'] as const) if (event[key]) tags[key] = event[key];
  const payload = {
    event_id: id,
    timestamp: now.getTime() / 1000,
    platform: 'node',
    level: 'error',
    environment: event.environment,
    ...(event.release ? { release: event.release } : {}),
    exception: { values: [{ type: event.name, value: event.message }] },
    tags,
    extra: { stack: event.stack },
  };
  return [
    JSON.stringify({ event_id: id, sent_at: now.toISOString(), dsn: `https://${dsn.publicKey}@${dsn.host}/${dsn.projectId}` }),
    JSON.stringify({ type: 'event' }),
    JSON.stringify(payload),
  ].join('\n');
}

// At most one report per key in each 60 second window. The table is bounded so a stream of distinct errors cannot grow it.
export function shouldSend(key: string, now: number, seen: Map<string, number>): boolean {
  const last = seen.get(key);
  if (last !== undefined && now - last < SAMPLE_WINDOW_MS) return false;
  seen.delete(key);
  seen.set(key, now);
  if (seen.size > MAX_SEEN) {
    for (const [entry, at] of seen) if (now - at >= SAMPLE_WINDOW_MS) seen.delete(entry);
    for (const entry of seen.keys()) { if (seen.size <= MAX_SEEN) break; seen.delete(entry); }
  }
  return true;
}

const recent = new Map<string, number>();

async function send(dsn: ParsedDsn, body: string, timeoutMs: number): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(dsn.envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_client=flought-server/1.0, sentry_key=${dsn.publicKey}`,
      },
      body,
      signal: controller.signal,
    });
  } finally { clearTimeout(timer); }
}

// Resolves within timeoutMs plus a moment and never rejects, so a caller may await it without risk.
export async function reportServerError(error: unknown, request?: RequestInfo, context?: ErrorContext, options: { timeoutMs?: number } = {}): Promise<void> {
  try {
    const event = buildEvent(error, request, context, { environment: process.env.VERCEL_ENV || process.env.NODE_ENV, release: process.env.VERCEL_GIT_COMMIT_SHA });
    console.error(JSON.stringify({ kind: 'server-error', ...event }));
    const dsn = parseDsn(process.env.SENTRY_DSN);
    if (!dsn || !shouldSend(`${event.name} ${event.route}`, Date.now(), recent)) return;
    await send(dsn, buildEnvelope(event, dsn), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  } catch { /* reporting must never turn one failure into two */ }
}
