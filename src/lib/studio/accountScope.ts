import { getPublicAuthConfig } from '../auth/config';
import { isRecord } from '../handles';
import { parseRecoveryScope, type RecoveryScope } from '../browserRecoveryScope';

export class RecoveryIdentityError extends Error {}

export async function resolveRecoveryScope(): Promise<RecoveryScope> {
  if (!getPublicAuthConfig()) return 'legacy';
  const response = await fetch('/api/account', { cache: 'no-store' });
  const data: unknown = await response.json();
  if (!response.ok || !isRecord(data)) throw new Error('Could not verify your account. Try opening Studio again.');
  if (data.enabled === false) return 'legacy';
  if (data.enabled === true && data.user === null && data.guestStudio === true) return 'guest';
  if (data.enabled !== true || !isRecord(data.user)) throw new Error('Sign in to open your account drafts.');
  if (data.user.confirmed !== true && data.user.accessAllowed !== true) throw new Error('Confirm your email to open your account drafts.');
  const scope = parseRecoveryScope('account:' + String(data.user.id));
  if (!scope) throw new Error('Could not verify your account. Try opening Studio again.');
  return scope;
}

export function assertRecoveryScope(scope: RecoveryScope, returned: RecoveryScope | undefined): void {
  // A guest never talks to the server, so a server that answers anyway can only answer as the browser session.
  if (returned === scope || scope === 'legacy' && returned === undefined || scope === 'guest' && (returned === undefined || returned === 'legacy')) return;
  throw new RecoveryIdentityError('Your account changed. Reopen Studio before saving this draft.');
}
