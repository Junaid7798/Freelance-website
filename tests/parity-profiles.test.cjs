// Parity tests run the real Supabase adapter modules against an in-memory fake client.
// The fake mirrors SQLite repository rules so both legs assert the same observable behavior.
// These tests do not execute supabase/migrations or talk to Postgres.
// A passing run does not prove Postgres/SQL parity—only adapter contract alignment.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');
const { runProfileParityScenarios } = require('./parity/profile-scenarios.cjs');
const { createSupabaseHarness } = require('./parity/supabase-fake.cjs');

const { createHash } = require('node:crypto');
const OWNER_TOKEN_A = 'a'.repeat(64);
const OWNER_TOKEN_B = 'b'.repeat(64);
const OWNER_A = createHash('sha256').update(OWNER_TOKEN_A).digest('hex');
const OWNER_B = createHash('sha256').update(OWNER_TOKEN_B).digest('hex');

function withSqliteDir(run) {
  const previous = process.env.FLOUGHT_DATA_DIR;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-parity-'));
  process.env.FLOUGHT_DATA_DIR = directory;
  delete process.env.FLOUGHT_DATA_BACKEND;
  const cache = new Map();
  loadTs('src/lib/server/database.ts', {}, cache).getDatabase();
  const repos = {
    profiles: loadTs('src/lib/server/repositories/sqliteProfiles.ts', {}, cache).sqliteProfiles,
    subscribers: loadTs('src/lib/server/repositories/sqliteSubscribers.ts', {}, cache).sqliteSubscribers,
  };
  return run(repos).finally(() => {
    if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previous;
    try { fs.rmSync(directory, { recursive: true, force: true }); }
    catch (error) { if (error?.code !== 'EPERM' && error?.code !== 'EBUSY') throw error; }
  });
}

test('profile repository parity: SQLite vs Supabase fake', async () => {
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const draft = asFreeProfile({ ...fixture, username: 'parity-profile', planStatus: 'pro', isVerified: true });
  const { HttpError } = loadTs('src/lib/server/http.ts');
  const ctx = { ownerA: OWNER_A, ownerB: OWNER_B, draft, fixture, HttpError };

  await withSqliteDir(async (sqlite) => {
    await runProfileParityScenarios({ ...ctx, profiles: sqlite.profiles, subscribers: sqlite.subscribers });
  });

  const supabase = createSupabaseHarness(loadTs, { legacyOwner: OWNER_A, ownerToken: OWNER_TOKEN_A });
  supabase.useLegacyOwner(OWNER_A, OWNER_TOKEN_A);
  await runProfileParityScenarios({ ...ctx, profiles: supabase.repos.profiles, subscribers: supabase.repos.subscribers });
});

test('Supabase profile adapter rejects mismatched account owners (by design vs legacy hash)', async () => {
  const harness = createSupabaseHarness(loadTs, { legacyOwner: OWNER_A, ownerToken: OWNER_TOKEN_A });
  const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, username: 'parity-account' });
  const saved = await harness.repos.profiles.saveEditorProfile(fixture, OWNER_A, false, 0);
  assert.equal(saved.revision, 1);
  await assert.rejects(
    harness.repos.profiles.saveEditorProfile(saved.profile, 'account:' + '22222222-2222-4222-8222-222222222222', false, saved.revision),
    (error) => error.status === 401,
  );
});
