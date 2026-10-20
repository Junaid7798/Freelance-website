const { test } = require('node:test');
const assert = require('node:assert/strict');

function chain(result) {
  const self = {
    eq() { return self; },
    maybeSingle: async () => result,
  };
  return self;
}

function fakeClient({ existingProfile = null } = {}) {
  const tables = { profiles: [], published_profiles: [], profile_leads: [], profile_assets: [], published_profile_assets: [], profile_entitlements: [] };
  const saves = [];
  return {
    tables,
    saves,
    from(table) {
      return {
        select() {
          if (table === 'profiles') {
            return chain({ data: existingProfile, error: null });
          }
          if (table === 'profile_entitlements') return chain({ data: null, error: null });
          return chain({ data: null, error: null });
        },
        upsert(row, { onConflict }) {
          tables[table].push({ row, onConflict });
          return Promise.resolve({ error: null });
        },
        insert(row) {
          tables[table].push({ row });
          return Promise.resolve({ error: null });
        },
        update() {
          return { eq() { return { eq: async () => ({ error: null }) }; } };
        },
      };
    },
    rpc(name, args) {
      saves.push({ name, args });
      return Promise.resolve({ error: null });
    },
  };
}

test('importManifest skips draft writes for claimed profiles', async () => {
  const { importManifest } = await import('../scripts/migrate/lib/supabase-writer.mjs');
  const client = fakeClient({
    existingProfile: {
      id: '11111111-1111-4111-8111-111111111111',
      owner_user_id: '22222222-2222-4222-8222-222222222222',
      handle: 'demo',
      payload_id: 'id-1',
    },
  });
  const manifest = {
    profiles: [{
      username: 'demo', legacyOwnerHash: 'a'.repeat(64), revision: 1, updatedAt: new Date().toISOString(),
      draft: { id: 'id-1', username: 'demo', displayName: 'Demo', blocks: [] },
      published: { id: 'id-1', username: 'demo', displayName: 'Pub', blocks: [] },
      legacyGrandfathered: true,
    }],
    leads: [], assets: [], publishedAssets: [], entitlements: [], hostnames: [],
    digests: { profiles: 'x', leads: 'y', assets: 'z' },
  };
  const checkpoint = { version: 1, profileIds: {}, completed: [] };
  const phases = [];
  await importManifest(manifest, checkpoint, client, async () => phases.push('saved'));
  assert.equal(client.tables.profiles.length, 0);
  assert.equal(client.tables.published_profiles.length, 0);
  assert.ok(checkpoint.claimedProfiles.includes('demo'));
  assert.ok(phases.includes('saved'));
});

test('importManifest upserts unclaimed legacy profiles', async () => {
  const { importManifest } = await import('../scripts/migrate/lib/supabase-writer.mjs');
  const client = fakeClient();
  const manifest = {
    profiles: [{
      username: 'demo', legacyOwnerHash: 'a'.repeat(64), revision: 1, updatedAt: new Date().toISOString(),
      draft: { id: 'id-1', username: 'demo', displayName: 'Demo', blocks: [] },
      published: null, legacyGrandfathered: false,
    }],
    leads: [], assets: [], publishedAssets: [], entitlements: [], hostnames: [],
    digests: { profiles: 'x', leads: 'y', assets: 'z' },
  };
  const checkpoint = { version: 1, profileIds: {}, completed: [] };
  await importManifest(manifest, checkpoint, client, async () => {});
  assert.equal(client.tables.profiles.length, 1);
});
