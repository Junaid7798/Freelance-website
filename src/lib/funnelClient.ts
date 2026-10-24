import type { ClientFunnelStep, FunnelAudience } from './funnel';

const reported = new Set<ClientFunnelStep>();

// Reports one funnel step per page load. A counter, not a tracker: the request carries only the step and an optional
// audience, no id and no cookie. Every failure is swallowed because analytics must never break the page.
export function reportFunnel(step: ClientFunnelStep, audience?: FunnelAudience): void {
  try {
    if (reported.has(step)) return;
    reported.add(step);
    const body = JSON.stringify(audience ? { step, audience } : { step });
    if (typeof navigator !== 'undefined' && navigator.sendBeacon?.('/api/funnel', new Blob([body], { type: 'application/json' }))) return;
    if (typeof fetch === 'function') {
      void fetch('/api/funnel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
    }
  } catch { /* ignore */ }
}
