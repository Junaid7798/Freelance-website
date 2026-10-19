import { isRecord } from '../../handles';
import type { AuditStrategy, LabReport } from '../../analytics/lab';
import { HttpError } from '../http';
import { auditTarget } from './policy';

const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const MAX_PROVIDER_BYTES = 8_000_000;
const PROVIDER_TIMEOUT_MS = 45_000;
type Fetch = typeof fetch;

async function providerJson(response: Response): Promise<unknown> {
  if (Number(response.headers.get('content-length')) > MAX_PROVIDER_BYTES) throw new HttpError(502, 'The provider response is too large.');
  const reader = response.body?.getReader();
  if (!reader) throw new HttpError(502, 'The provider returned no measurement.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_PROVIDER_BYTES) { await reader.cancel(); throw new HttpError(502, 'The provider response is too large.'); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } finally { reader.releaseLock(); }
}

function metric(audits: Record<string, unknown>, key: string): number | null {
  const audit = audits[key];
  return isRecord(audit) && typeof audit.numericValue === 'number' && Number.isFinite(audit.numericValue)
    && audit.numericValue >= 0 ? audit.numericValue : null;
}

export function pageSpeedReport(value: unknown, targetUrl: string, strategy: AuditStrategy): LabReport {
  const result = isRecord(value) ? value.lighthouseResult : null;
  if (!isRecord(result) || result.runtimeError || !isRecord(result.audits)
    || typeof result.fetchTime !== 'string' || !Number.isFinite(Date.parse(result.fetchTime))
    || typeof result.lighthouseVersion !== 'string' || result.lighthouseVersion.length > 40) throw new HttpError(502, 'PageSpeed returned no valid lab measurement.');
  const categories = isRecord(result.categories) ? result.categories : {};
  const performance = isRecord(categories.performance) ? categories.performance : {};
  const score = performance.score;
  const finalUrl = auditTarget(result.finalDisplayedUrl || result.finalUrl || targetUrl);
  return { source: 'pagespeed-lab', targetUrl, finalUrl, strategy, analyzedAt: result.fetchTime,
    lighthouseVersion: result.lighthouseVersion,
    performanceScore: typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 1 ? Math.round(score * 100) : null,
    metrics: { fcpMs: metric(result.audits, 'first-contentful-paint'), lcpMs: metric(result.audits, 'largest-contentful-paint'),
      tbtMs: metric(result.audits, 'total-blocking-time'), cls: metric(result.audits, 'cumulative-layout-shift'), speedIndexMs: metric(result.audits, 'speed-index') } };
}

export async function measurePageSpeed(target: string, strategy: AuditStrategy, key: string, request: Fetch = fetch): Promise<LabReport> {
  const targetUrl = auditTarget(target);
  const endpoint = new URL(ENDPOINT);
  endpoint.searchParams.set('url', targetUrl);
  endpoint.searchParams.set('strategy', strategy);
  endpoint.searchParams.set('category', 'performance');
  endpoint.searchParams.set('key', key);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => {
    controller.abort(); reject(new HttpError(504, 'PageSpeed took too long. Please retry later.'));
  }, PROVIDER_TIMEOUT_MS); });
  try {
    return await Promise.race([timeout, (async (): Promise<LabReport> => {
      const response = await request(endpoint.toString(), { signal: controller.signal, redirect: 'error', cache: 'no-store' });
      if (!response.ok) throw new HttpError(response.status === 429 ? 429 : 502,
        response.status === 429 ? 'PageSpeed quota is temporarily exhausted.' : 'PageSpeed could not measure this URL.');
      return pageSpeedReport(await providerJson(response), targetUrl, strategy);
    })()]);
  } catch (error: unknown) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'PageSpeed is unavailable. Please retry later.');
  } finally { clearTimeout(timer); }
}
