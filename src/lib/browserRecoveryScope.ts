/**
 * 'legacy' is the browser-session owner. 'guest' is a signed-out visitor trying Studio: it exists only in this
 * browser, is never sent to the server, and its drafts are adopted by the account the visitor creates at Publish.
 */
export type RecoveryScope = 'legacy' | 'guest' | `account:${string}`;

const ACCOUNT_SCOPE = /^account:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;

export function parseRecoveryScope(value: unknown): RecoveryScope | null {
  if (value === 'legacy' || value === 'guest') return value;
  return typeof value === 'string' && ACCOUNT_SCOPE.test(value) ? value as RecoveryScope : null;
}

export function scopedStorageKey(key: string, scope: RecoveryScope | null): string {
  if (!parseRecoveryScope(scope)) throw new Error('Verify your account before opening browser recovery.');
  return scope === 'legacy' ? key : `${key}:${scope}`;
}
