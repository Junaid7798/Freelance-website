// Funnel steps and audiences, shared by the browser reporter, the /api/funnel route and the server hooks. The lists
// mirror the whitelist in supabase/migrations/20261024000800_funnel_counters.sql (tests/funnel.test.cjs checks both).
// The browser may report only the steps it can honestly observe; the rest are written by the server.
export const FUNNEL_AUDIENCES = ['influencers', 'musicians', 'visual-makers', 'general'] as const;
export const CLIENT_FUNNEL_STEPS = ['landing_view', 'audience_view', 'studio_open', 'first_link', 'publish_click', 'upgrade_view', 'shared'] as const;
export const SERVER_FUNNEL_STEPS = ['signup_done', 'published', 'checkout_started', 'paid', 'waitlist_joined'] as const;
export const FUNNEL_STEPS = [...CLIENT_FUNNEL_STEPS, ...SERVER_FUNNEL_STEPS] as const;

export type FunnelAudience = (typeof FUNNEL_AUDIENCES)[number];
export type ClientFunnelStep = (typeof CLIENT_FUNNEL_STEPS)[number];
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export function isFunnelStep(value: unknown): value is FunnelStep {
  return typeof value === 'string' && (FUNNEL_STEPS as readonly string[]).includes(value);
}

export function isClientFunnelStep(value: unknown): value is ClientFunnelStep {
  return typeof value === 'string' && (CLIENT_FUNNEL_STEPS as readonly string[]).includes(value);
}

export function isFunnelAudience(value: unknown): value is FunnelAudience {
  return typeof value === 'string' && (FUNNEL_AUDIENCES as readonly string[]).includes(value);
}

export type FunnelBody = { ok: true; step: ClientFunnelStep; audience: FunnelAudience | null } | { ok: false };

// A missing or null audience stays null; the database counts it as general. Any other value must be on the list.
export function parseFunnelBody(input: unknown): FunnelBody {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { ok: false };
  const { step, audience } = input as { step?: unknown; audience?: unknown };
  if (!isClientFunnelStep(step)) return { ok: false };
  if (audience === undefined || audience === null) return { ok: true, step, audience: null };
  return isFunnelAudience(audience) ? { ok: true, step, audience } : { ok: false };
}

// Admin read side. Rows come from funnel_summary (one per day, step and audience).
export interface FunnelRow { day: string; step: FunnelStep; audience: FunnelAudience; events: number }
export interface FunnelStepSummary { step: FunnelStep; total: number; audiences: Record<FunnelAudience, number> }

// The order a visitor meets the steps in, for the admin table.
export const FUNNEL_ORDER: readonly FunnelStep[] = ['landing_view', 'audience_view', 'waitlist_joined', 'studio_open', 'first_link',
  'publish_click', 'signup_done', 'published', 'shared', 'upgrade_view', 'checkout_started', 'paid'];

export function clampFunnelDays(days: number): number {
  return Number.isFinite(days) ? Math.min(90, Math.max(1, Math.floor(days))) : 30;
}

export function summarizeFunnel(rows: readonly FunnelRow[]): FunnelStepSummary[] {
  const steps = new Map<FunnelStep, FunnelStepSummary>(FUNNEL_ORDER.map((step) => [step,
    { step, total: 0, audiences: { influencers: 0, musicians: 0, 'visual-makers': 0, general: 0 } }]));
  for (const row of rows) {
    const entry = isFunnelStep(row.step) && isFunnelAudience(row.audience) ? steps.get(row.step) : undefined;
    if (!entry || !Number.isFinite(row.events)) continue;
    entry.total += row.events;
    entry.audiences[row.audience] += row.events;
  }
  return [...steps.values()];
}
