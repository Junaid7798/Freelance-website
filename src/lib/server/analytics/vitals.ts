import 'server-only';
import { createHash } from 'node:crypto';
import { AUDIENCE_SLUGS, audiencePath } from '@/lib/audiences';
import { normalizeHandle, isRecord } from '@/lib/handles';
import { publicSiteOrigin } from '@/lib/urlSafety';

export const VITAL_METRICS = new Set(['LCP', 'INP', 'CLS', 'FCP', 'TTFB']);
const MARKETING_ROUTES = new Set(['/', '/templates', '/pricing', '/terms', '/privacy', '/terms/refunds', '/terms/acceptable-use', '/terms/copyright', '/privacy/cookies', ...AUDIENCE_SLUGS.map(audiencePath)]);
const MAX_METRIC: Record<string, number> = { LCP: 120_000, INP: 120_000, FCP: 120_000, TTFB: 120_000, CLS: 10 };

export type VitalsPayload = { name: string; value: number; route: string; deliveryKey: string };

function cleanPath(pathname: string): string {
  const raw = pathname.split('?')[0]?.split('#')[0] || '/';
  if (!raw.startsWith('/')) return '';
  return raw.length > 1 && raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export function isConfiguredSiteHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  if (!normalized || normalized === 'localhost' || normalized === '127.0.0.1') return true;
  try {
    return new URL(publicSiteOrigin()).hostname.toLowerCase() === normalized;
  } catch {
    return false;
  }
}

export function normalizeVitalsRoute(pathname: string, requestHost = ''): string | null {
  const path = cleanPath(pathname);
  if (!path) return null;
  if (path === '/') {
    return isConfiguredSiteHost(requestHost) ? '/' : '/[username]';
  }
  if (MARKETING_ROUTES.has(path)) return path;
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 1) {
    const seg = parts[0].toLowerCase();
    if (['studio', 'account', 'analytics', 'audit', 'auth', 'api'].includes(seg)) return null;
    const handle = normalizeHandle(seg);
    return handle ? '/[username]' : null;
  }
  if (parts.length === 2 && parts[0] === 'account' && parts[1] === 'reset') return '/account/reset';
  return null;
}

export function parseVitalsBody(input: unknown, pathname: string, requestHost = ''): VitalsPayload {
  if (!isRecord(input)) throw new Error('Send a vitals object.');
  const name = typeof input.name === 'string' ? input.name.toUpperCase() : '';
  if (!VITAL_METRICS.has(name)) throw new Error('Unsupported vitals metric.');
  const value = typeof input.value === 'number' && Number.isFinite(input.value) ? input.value : NaN;
  if (!(value >= 0) || value > (MAX_METRIC[name] ?? 0)) throw new Error('Vitals value is out of range.');
  const deliveryKey = typeof input.id === 'string' ? input.id.trim() : '';
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(deliveryKey)) throw new Error('Vitals delivery key is invalid.');
  const route = normalizeVitalsRoute(typeof input.route === 'string' ? input.route : pathname, requestHost);
  if (!route) throw new Error('Vitals route is not reportable.');
  return { name, value, route, deliveryKey };
}

export function vitalsSampleAccepted(deliveryKey: string): boolean {
  const raw = process.env.VITALS_SAMPLE_RATE ?? '0.1';
  const rate = Number.parseFloat(raw);
  if (!(rate > 0)) return false;
  if (rate >= 1) return true;
  const bucket = createHash('sha256').update(deliveryKey).digest()[0] / 255;
  return bucket < rate;
}

export function vitalsDeviceClass(agent: string): 'phone' | 'tablet' | 'desktop' {
  if (/ipad|tablet/i.test(agent)) return 'tablet';
  if (/mobile|iphone|android/i.test(agent)) return 'phone';
  return 'desktop';
}

export function logVitalsEvent(payload: VitalsPayload, device: 'phone' | 'tablet' | 'desktop'): void {
  console.log(JSON.stringify({ kind: 'vitals', name: payload.name, value: payload.value, route: payload.route, device }));
}
