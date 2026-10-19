export type RecoveryScope = 'legacy' | `account:${string}`;

const ACCOUNT_SCOPE = /^account:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;

export function parseRecoveryScope(value: unknown): RecoveryScope | null {
  if (value === 'legacy') return value;
  return typeof value === 'string' && ACCOUNT_SCOPE.test(value) ? value as RecoveryScope : null;
}

export function scopedStorageKey(key: string, scope: RecoveryScope | null): string {
  if (!parseRecoveryScope(scope)) throw new Error('Verify your account before opening browser recovery.');
  return scope === 'legacy' ? key : `${key}:${scope}`;
}
