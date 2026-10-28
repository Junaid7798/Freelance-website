const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { accountTrust } = loadTs('src/lib/auth/trust.ts');
const now = Date.parse('2026-10-27T10:00:00Z');
const proof = { version: 1, legacy_access: false, verified_email: 'creator@example.com',
  verified_at: '2026-10-27T09:00:00Z', credential_secured: true, needs_reverification: false };
const account = patch => ({ email: ' Creator@Example.com ', email_confirmed_at: '2026-10-20T00:00:00Z',
  app_metadata: { flought_auth: { ...proof, ...patch } } });

test('provider confirmation and user-editable metadata do not establish mailbox proof', () => {
  assert.equal(accountTrust({ email: 'creator@example.com', email_confirmed_at: 'old', user_metadata: { flought_auth: proof } }, now).accessAllowed, false);
  assert.equal(accountTrust({ email: 'creator@example.com', app_metadata: { flought_auth: proof } }, now).confirmed, false);
});

test('fresh proof is typed, current-email bound and timestamp checked', () => {
  assert.equal(accountTrust(account({}), now).confirmed, true);
  for (const patch of [{ version: '1' }, { legacy_access: undefined }, { verified_email: 'old@example.com' },
    { verified_at: 'invalid' }, { verified_at: '2027-01-01T00:00:00Z' }, { credential_secured: 'true' },
    { needs_reverification: true }, { needs_reverification: undefined }]) {
    assert.equal(accountTrust(account(patch), now).confirmed, false, JSON.stringify(patch));
  }
});

test('explicit legacy continuity keeps access without granting verified privileges', () => {
  const value = accountTrust(account({ legacy_access: true, verified_email: undefined, needs_reverification: true }), now);
  assert.equal(value.accessAllowed, true);
  assert.equal(value.confirmed, false);
  assert.equal(value.needsReverification, true);
  assert.equal(accountTrust(account({ legacy_access: 'true', verified_email: undefined }), now).accessAllowed, false);
});

test('unconfirmed identities and expired account cookies cannot downgrade to browser ownership', async () => {
  let user = { id: 'creator', confirmed: false, accessAllowed: false };
  const { requestOwner } = loadTs('src/lib/auth/identity.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '../server/config': { dataBackend: () => 'supabase' },
    './server': { accountClient: async () => ({}), verifiedAccount: async () => user },
  });
  const request = cookie => new Request('https://flought.test', { headers: { cookie } });
  await assert.rejects(requestOwner(request('flought_owner=' + 'a'.repeat(64))), /Confirm/);
  user = { id: 'creator', confirmed: false, accessAllowed: true };
  assert.equal(await requestOwner(request('')), 'account:creator');
  user = null;
  await assert.rejects(requestOwner(request('sb-project-auth-token.0=expired; flought_owner=' + 'a'.repeat(64))), /Sign in again/);
  assert.match(await requestOwner(request('flought_owner=' + 'a'.repeat(64))), /^[a-f0-9]{64}$/);
});
