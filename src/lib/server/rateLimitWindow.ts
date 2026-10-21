import 'server-only';

/** Mirrors public.rate_limit_consume fixed-window increment semantics. */
export function fixedWindowConsume(existingCount: number | undefined, limit: number): { count: number; allowed: boolean } {
  const count = (existingCount ?? 0) + 1;
  return { count, allowed: count <= limit };
}

export function windowStartMs(nowMs: number, windowMs: number): number {
  return Math.floor(nowMs / windowMs) * windowMs;
}

/** A failed shared counter must not decide the request. The local counter does. */
export function allowSharedOrLocal(shared: { allowed: boolean; error: boolean } | null, localAllowed: boolean): boolean {
  if (shared && !shared.error) return shared.allowed;
  return localAllowed;
}
