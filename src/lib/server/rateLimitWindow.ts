import 'server-only';

/** A failed shared counter must not decide the request. The local counter does. */
export function allowSharedOrLocal(shared: { allowed: boolean; error: boolean } | null, localAllowed: boolean): boolean {
  if (shared && !shared.error) return shared.allowed;
  return localAllowed;
}
