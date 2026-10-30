import 'server-only';

/** A failed shared counter must not decide the request. The local counter does. */
export function allowSharedOrLocal(shared: { allowed: boolean; error: boolean } | null, localAllowed: boolean): boolean {
  if (shared && !shared.error) return shared.allowed;
  return localAllowed;
}

/** The shared counter uses windows aligned to the epoch, so the exact time left in the current one is known. */
export function secondsUntilWindowEnds(windowMs: number, now = Date.now()): number {
  return Math.max(1, Math.ceil((windowMs - (now % windowMs)) / 1000));
}
