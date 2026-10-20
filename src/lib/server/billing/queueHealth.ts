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
