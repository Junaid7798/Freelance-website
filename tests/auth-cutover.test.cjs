const { test } = require('node:test');
const assert = require('node:assert/strict');

const CUTOFF = '2026-10-27T00:00:00.000Z';
const PROJECT = 'https://example.supabase.co';

function authUser(id, createdAt, fields = {}) {
  return { id, created_at: createdAt, email: `${id}@example.invalid`, email_confirmed_at: null,
    app_metadata: {}, user_metadata: {}, ...fields };
}

function mockClient(initialUsers) {
  const users = structuredClone(initialUsers);
  const calls = { pages: [], reads: [], updates: [], rpcs: [] };
  const client = {
    rpc: async (name) => {
      calls.rpcs.push(name);
      if (name === 'auth_cutover_status') return { data: { cutover_at: CUTOFF, finalized_at: null }, error: null };
      if (name === 'finalize_auth_cutover') return { data: true, error: null };
      throw new Error(`Unexpected RPC ${name}`);
    },
    auth: { admin: {
      listUsers: async ({ page, perPage }) => {
        calls.pages.push(page);
        const start = (page - 1) * perPage;
        return { data: { users: users.slice(start, start + perPage) }, error: null };
      },
      getUserById: async (id) => {
        calls.reads.push(id);
        return { data: { user: users.find((user) => user.id === id) }, error: null };
      },
      updateUserById: async (id, update) => {
        calls.updates.push({ id, update: structuredClone(update) });
        const user = users.find((entry) => entry.id === id);
        user.app_metadata = structuredClone(update.app_metadata);
        return { data: { user }, error: null };
      },
    } },
  };
  return { client, users, calls };
}

test('cutover snapshot paginates, filters by the database cutoff, and stores no email data', async () => {
  const { snapshotCutover } = await import('../scripts/auth-cutover.mjs');
  const many = Array.from({ length: 1001 }, (_, index) => authUser(`user-${index}`, '2026-10-26T00:00:00.000Z'));
  many.push(authUser('after-cutoff', '2026-10-28T00:00:00.000Z'));
  const { client, calls } = mockClient(many);
  const result = await snapshotCutover(client, PROJECT);
  assert.equal(result.manifest.userIds.length, 1001);
  assert.deepEqual(calls.pages, [1, 2]);
  assert.equal(Object.hasOwn(result.manifest, 'emails'), false);
  assert.equal(JSON.stringify(result.manifest).includes('@example.invalid'), false);
  assert.equal(JSON.stringify(result.manifest).includes('service_role'), false);
  assert.equal(result.manifest.userIds.includes('after-cutoff'), false);
});

test('apply preserves valid proof and unrelated app metadata, marks only manifest users, then finalizes', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const old = authUser('old', '2026-10-26T00:00:00.000Z', {
    email: ' Old@Example.invalid ', email_confirmed_at: '2026-10-26T10:00:00.000Z',
    app_metadata: { provider: 'email', unrelated: { keep: true }, flought_auth: { verified_email: 'forged' } },
    user_metadata: { flought_auth: { verified_email: 'old@example.invalid', credential_secured: true } },
  });
  const unconfirmed = authUser('pending', '2026-10-26T00:00:00.000Z', {
    app_metadata: { provider: 'email', preserve: 'yes' },
  });
  const verified = authUser('verified', '2026-10-26T00:00:00.000Z', {
    email: 'verified@example.invalid', email_confirmed_at: '2026-10-26T10:00:00.000Z',
    app_metadata: { role: 'creator', flought_auth: { version: 1, legacy_access: false,
      verified_email: 'verified@example.invalid', verified_at: '2026-10-26T11:00:00.000Z',
      credential_secured: true, needs_reverification: false } },
  });
  const after = authUser('after', '2026-10-28T00:00:00.000Z', { email_confirmed_at: '2026-10-28T00:00:00.000Z' });
  const { client, users, calls } = mockClient([old, unconfirmed, verified, after]);
  const { manifest } = await snapshotCutover(client, PROJECT);
  const result = await applyCutover(client, manifest, PROJECT, { finalize: true });
  assert.equal(result.updated, 2);
  assert.equal(result.unchanged, 1);
  assert.equal(result.finalized, true);
  assert.deepEqual(calls.updates.map((call) => call.id), ['old', 'pending']);
  assert.equal(users[0].app_metadata.provider, 'email');
  assert.deepEqual(users[0].app_metadata.unrelated, { keep: true });
  assert.deepEqual(users[0].app_metadata.flought_auth, { version: 1, legacy_access: true,
    verified_email: '', verified_at: '', credential_secured: false, needs_reverification: true });
  assert.equal(users[0].app_metadata.flought_auth.verified_email, '');
  assert.equal(users[1].app_metadata.flought_auth.legacy_access, false);
  assert.equal(users[2].app_metadata.flought_auth.verified_email, 'verified@example.invalid');
  assert.equal(users[3].app_metadata.flought_auth, undefined);
  assert.equal(calls.rpcs.filter((name) => name === 'finalize_auth_cutover').length, 1);
});

test('cutover refuses a manifest from another project or a changed cutoff before any metadata writes', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const { client, calls } = mockClient([authUser('old', '2026-10-26T00:00:00.000Z')]);
  const { manifest } = await snapshotCutover(client, PROJECT);
  await assert.rejects(() => applyCutover(client, { ...manifest, projectUrl: 'https://other.supabase.co' }, PROJECT), /different Supabase project/);
  await assert.rejects(() => applyCutover(client, { ...manifest, cutoverAt: '2026-10-28T00:00:00.000Z' }, PROJECT), /cutoff does not match/);
  assert.equal(calls.updates.length, 0);
});

test('cutover refuses to apply if the pre-cutover snapshot changed', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const { client, users, calls } = mockClient([authUser('old', '2026-10-26T00:00:00.000Z')]);
  const { manifest } = await snapshotCutover(client, PROJECT);
  users.push(authUser('added-before-cutoff', '2026-10-26T12:00:00.000Z'));
  await assert.rejects(() => applyCutover(client, manifest, PROJECT), /user set changed/);
  assert.equal(calls.updates.length, 0);
});
