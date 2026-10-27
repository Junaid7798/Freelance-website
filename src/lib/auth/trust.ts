export interface AccountTrust {
  confirmed: boolean;
  accessAllowed: boolean;
  needsReverification: boolean;
}

interface AuthRecord {
  email?: string;
  email_confirmed_at?: string;
  app_metadata?: Record<string, unknown>;
}

export function normalizedAccountEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function accountTrust(user: AuthRecord, now = Date.now()): AccountTrust {
  const value = user.app_metadata?.flought_auth;
  const proof = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
  const providerConfirmed = Boolean(user.email_confirmed_at);
  const versioned = proof.version === 1;
  const email = normalizedAccountEmail(user.email ?? '');
  const timestamp = typeof proof.verified_at === 'string' ? Date.parse(proof.verified_at) : NaN;
  const hasTimestamp = Number.isFinite(timestamp) && timestamp <= now;
  const confirmed = providerConfirmed && versioned && email.length > 0
    && typeof proof.legacy_access === 'boolean' && proof.verified_email === email && hasTimestamp
    && proof.credential_secured === true && proof.needs_reverification === false;
  const legacyAccess = providerConfirmed && versioned && proof.legacy_access === true;
  return { confirmed, accessAllowed: confirmed || legacyAccess, needsReverification: !confirmed };
}
