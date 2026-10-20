// Parity tests run the real Supabase adapter modules against an in-memory fake client.
// The fake mirrors SQLite repository rules so both legs assert the same observable behavior.
// These tests do not execute supabase/migrations or talk to Postgres.
// A passing run does not prove Postgres/SQL parity—only adapter contract alignment.

const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');
const { runAssetParityScenarios } = require('./parity/asset-scenarios.cjs');
const { createSupabaseHarness } = require('./parity/supabase-fake.cjs');

const { createHash } = require('node:crypto');
const OWNER_TOKEN_A = 'a'.repeat(64);
const OWNER_TOKEN_B = 'b'.repeat(64);
const OWNER_A = createHash('sha256').update(OWNER_TOKEN_A).digest('hex');
const OWNER_B = createHash('sha256').update(OWNER_TOKEN_B).digest('hex');

test('asset repository parity: SQLite vs Supabase fake', async () => {
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const draft = asFreeProfile({ ...fixture, username: 'parity-asset-base' });
  const previous = process.env.FLOUGHT_DATA_DIR;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-parity-assets-'));
  process.env.FLOUGHT_DATA_DIR = directory;
  const cache = new Map();
  loadTs('src/lib/server/database.ts', {}, cache).getDatabase();
  const sqlite = {
    assets: loadTs('src/lib/server/repositories/sqliteAssets.ts', {}, cache).sqliteAssets,
    profiles: loadTs('src/lib/server/repositories/sqliteProfiles.ts', {}, cache).sqliteProfiles,
  };
  const ctx = { assets: sqlite.assets, profiles: sqlite.profiles, ownerA: OWNER_A, ownerB: OWNER_B, draft, asFreeProfile };
  try {
    await runAssetParityScenarios(ctx);
  } finally {
    if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previous;
    try { fs.rmSync(directory, { recursive: true, force: true }); }
    catch (error) { if (error?.code !== 'EPERM' && error?.code !== 'EBUSY') throw error; }
  }

  const supabase = createSupabaseHarness(loadTs, { legacyOwner: OWNER_A, ownerToken: OWNER_TOKEN_A });
  supabase.useLegacyOwner(OWNER_A, OWNER_TOKEN_A);
  await runAssetParityScenarios({
    ...ctx,
    assets: supabase.repos.assets,
    profiles: supabase.repos.profiles,
    readPrivateAsset: async (id, owner) => {
      supabase.setOwnerToken(owner === OWNER_B ? OWNER_TOKEN_B : OWNER_TOKEN_A);
      return supabase.repos.assets.readImage(id);
    },
  });
});
