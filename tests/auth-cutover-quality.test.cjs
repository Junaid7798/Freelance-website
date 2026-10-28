const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CUTOFF = '2026-10-27T00:00:00.000Z';
const PROJECT = 'https://example.supabase.co';

function user(id) {
  return { id, created_at: '2026-10-26T00:00:00.000Z', email: `${id}@example.invalid`,
    email_confirmed_at: '2026-10-26T00:00:00.000Z', app_metadata: { provider: 'email' }, user_metadata: {} };
}

function clientFor(users, options = {}) {
  const calls = { updates: [], reads: 0, lists: 0, finalized: 0 };
  let failedWrite = false;
  return {
    calls,
    client: {
      rpc: async (name) => {
        if (name === 'auth_cutover_status') return { data: { cutover_at: CUTOFF,
          finalized_at: options.finalized ? '2026-10-27T01:00:00.000Z' : null }, error: null };
        if (name === 'finalize_auth_cutover') { calls.finalized += 1; return { data: true, error: null }; }
        throw new Error(`Unexpected RPC ${name}`);
      },
      auth: { admin: {
        listUsers: async ({ page }) => {
          calls.lists += 1;
          if (options.listError) return { data: null, error: { message: 'unavailable' } };
          return { data: { users: page === 1 ? users : [] }, error: null };
        },
        getUserById: async (id) => {
          calls.reads += 1;
          if (options.missingRead) return { data: { user: null }, error: null };
          return { data: { user: users.find((entry) => entry.id === id) }, error: null };
        },
        updateUserById: async (id, update) => {
          calls.updates.push(id);
          if (options.failSecondWrite && id === 'second' && !failedWrite) {
            failedWrite = true;
            return { data: null, error: { message: 'temporary failure' } };
          }
          const entry = users.find((candidate) => candidate.id === id);
          entry.app_metadata = structuredClone(update.app_metadata);
          return { data: { user: entry }, error: null };
        },
      } },
    },
  };
}

test('manifest path rejects traversal-like names inside data and accepts outside path without overwrite', async () => {
  const { manifestLocation } = await import('../scripts/auth-cutover.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-cutover-'));
  try {
    const dataDir = path.join(root, '.data');
    fs.mkdirSync(dataDir);
    const traversalName = path.join(dataDir, '..notes', 'cohort.json');
    fs.mkdirSync(path.dirname(traversalName));
    assert.throws(() => manifestLocation(traversalName, dataDir), /outside the persistent data directory/);
    const outside = path.join(root, 'cohort.json');
    assert.equal(manifestLocation(outside, dataDir), outside);
    fs.writeFileSync(outside, 'first', { flag: 'wx' });
    assert.throws(() => fs.writeFileSync(outside, 'second', { flag: 'wx' }), { code: 'EEXIST' });
    assert.equal(fs.readFileSync(outside, 'utf8'), 'first');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('partial metadata failure can resume idempotently and retain earlier metadata', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const users = [user('first'), user('second')];
  const setup = clientFor(users, { failSecondWrite: true });
  const { manifest } = await snapshotCutover(setup.client, PROJECT);
  await assert.rejects(() => applyCutover(setup.client, manifest, PROJECT), /temporary failure/);
  const firstMetadata = structuredClone(users[0].app_metadata);
  const result = await applyCutover(setup.client, manifest, PROJECT, { finalize: true });
  assert.equal(result.updated, 1);
  assert.equal(result.unchanged, 1);
  assert.deepEqual(users[0].app_metadata, firstMetadata);
  assert.equal(users[0].app_metadata.provider, 'email');
  assert.equal(users[1].app_metadata.flought_auth.legacy_access, true);
  assert.equal(setup.calls.finalized, 1);
});

test('admin read failures, listing failures, and malformed manifests stop before writes', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const listed = [user('one')];
  const snapshot = await snapshotCutover(clientFor(listed).client, PROJECT);
  const missing = clientFor([user('one')], { missingRead: true });
  await assert.rejects(() => applyCutover(missing.client, snapshot.manifest, PROJECT), /no longer available/);
  const listing = clientFor([user('one')], { listError: true });
  await assert.rejects(() => applyCutover(listing.client, snapshot.manifest, PROJECT), /listing failed/);
  const malformed = clientFor([user('one')]);
  await assert.rejects(() => applyCutover(malformed.client, { ...snapshot.manifest, userIds: ['one', 'one'] }, PROJECT), /malformed/);
  assert.deepEqual(missing.calls.updates, []);
  assert.deepEqual(listing.calls.updates, []);
  assert.deepEqual(malformed.calls.updates, []);
});

test('already finalized cutover refuses metadata writes and repeated finalization', async () => {
  const { snapshotCutover, applyCutover } = await import('../scripts/auth-cutover.mjs');
  const setup = clientFor([user('one')], { finalized: true });
  const { manifest } = await snapshotCutover(setup.client, PROJECT);
  await assert.rejects(() => applyCutover(setup.client, manifest, PROJECT, { finalize: true }), /already finalized/);
  assert.deepEqual(setup.calls.updates, []);
  assert.equal(setup.calls.finalized, 0);
});
