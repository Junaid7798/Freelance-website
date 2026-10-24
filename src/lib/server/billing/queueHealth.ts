import 'server-only';
import type { BillingQueueHealth } from './databaseTypes';

const HEALTH_KEYS: (keyof BillingQueueHealth)[] = [
  'deadEvents', 'overdueEvents', 'uncertainCheckouts', 'unresolvedEvents', 'founderUnassigned',
];

export function parseBillingQueueHealth(raw: unknown): BillingQueueHealth {
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const read = (key: keyof BillingQueueHealth) => (typeof value[key] === 'number' ? value[key] as number : 0);
  return {
    deadEvents: read('deadEvents'),
    overdueEvents: read('overdueEvents'),
    uncertainCheckouts: read('uncertainCheckouts'),
    unresolvedEvents: read('unresolvedEvents'),
    founderUnassigned: read('founderUnassigned'),
  };
}

export function billingAttentionRequired(health: BillingQueueHealth): boolean {
  return HEALTH_KEYS.some((key) => health[key] > 0);
}

// billing_release_founder_reservations returns { released, expired }; older deployments returned another shape.
export function parseReleaseResult(raw: unknown): { released: number; expired: number } {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const read = (key: string) => (typeof value[key] === 'number' && Number.isFinite(value[key]) ? value[key] as number : 0);
  return { released: read('released'), expired: read('expired') };
}
