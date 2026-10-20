const { createHash } = require('node:crypto');
const { createMemoryStore } = require('./memory-store.cjs');

function ptError(error) {
  if (error?.status) return { data: null, error: { code: 'PT' + error.status, message: error.message } };
  throw error;
}

function createSupabaseHarness(loadTs, options = {}) {
  const memory = createMemoryStore(loadTs);
  const { profilesApi, subscribersApi, storage, randomUUID } = memory;
  const accountId = options.accountId || '11111111-1111-4111-8111-111111111111';
  const accountOwner = 'account:' + accountId;
  let legacyOwner = options.legacyOwner;
  let ownerToken = options.ownerToken || 'd'.repeat(64);
  if (!legacyOwner) legacyOwner = createHash('sha256').update(ownerToken).digest('hex');
  let activeOwner = legacyOwner;

  function bucket() {
    return {
      upload(objectPath, bytes) {
        const prior = storage.get(objectPath) || {};
        const body = new Uint8Array(bytes);
        storage.set(objectPath, { ...prior, bytes: body, byteSize: body.length });
        return Promise.resolve({ error: null });
      },
      download(objectPath) {
        const entry = storage.get(objectPath);
        if (!entry?.bytes) return Promise.resolve({ data: null, error: { message: 'missing' } });
        return Promise.resolve({
          data: { size: entry.byteSize, arrayBuffer: async () => entry.bytes.buffer.slice(entry.bytes.byteOffset, entry.bytes.byteOffset + entry.bytes.byteLength) },
        });
      },
      remove() { return Promise.resolve({ error: null }); },
    };
  }

  function makeRpc(mode) {
    return {
      async rpc(name, args = {}) {
        try {
          const owner = mode === 'legacy' ? args.p_owner_hash || legacyOwner : accountOwner;
          if (name === 'get_published_profile') return { data: profilesApi.getPublishedProfile(args.p_handle), error: null };
          if (name === 'legacy_get_editor_profile' || name === 'account_get_editor_profile') {
            return { data: profilesApi.getEditorProfile(args.p_handle, owner), error: null };
          }
          if (name === 'legacy_save_editor_profile' || name === 'account_save_editor_profile') {
            return { data: profilesApi.saveEditorProfile(args.p_profile, owner, args.p_publish, args.p_revision), error: null };
          }
          if (name === 'capture_profile_lead') {
            await subscribersApi.captureSubscriber(args.p_handle, args.p_email);
            return { data: null, error: null };
          }
          if (name === 'legacy_read_subscribers' || name === 'account_read_subscribers') {
            return { data: await subscribersApi.readSubscribers(args.p_handle, owner), error: null };
          }
          if (name === 'legacy_register_asset' || name === 'account_register_asset') {
            const id = args.p_id || randomUUID();
            const objectPath = 'assets/' + id;
            storage.set(objectPath, { mime: args.p_mime, byteSize: args.p_byte_size, owner: activeOwner });
            return { data: { id, objectPath, mime: args.p_mime, byteSize: args.p_byte_size }, error: null };
          }
          if (name === 'get_public_asset') {
            const id = String(args.p_id || '').toLowerCase();
            const published = [...memory.publishedAssets].some((key) => key.endsWith(':' + id));
            const meta = storage.get('assets/' + id);
            if (!published || !meta) return { data: null, error: null };
            return { data: { id, objectPath: 'assets/' + id, mime: meta.mime, byteSize: meta.byteSize }, error: null };
          }
          if (name === 'legacy_get_asset' || name === 'account_get_asset') {
            const id = String(args.p_id || '').toLowerCase();
            const meta = storage.get('assets/' + id);
            const assetOwner = mode === 'legacy' ? args.p_owner_hash || legacyOwner : accountOwner;
            if (!meta || meta.owner !== assetOwner) return { data: null, error: null };
            return { data: { id, objectPath: 'assets/' + id, mime: meta.mime, byteSize: meta.byteSize }, error: null };
          }
          if (name === 'discard_failed_asset') return { data: true, error: null };
        } catch (error) {
          return ptError(error);
        }
        return { data: null, error: { code: 'PT503', message: 'Unhandled RPC ' + name } };
      },
      from(table) {
        if (table !== 'published_profiles') throw new Error('Unexpected table ' + table);
        return {
          select() {
            return {
              order() {
                return {
                  limit(count) {
                    const rows = profilesApi.listPublishedHandles(count);
                    return Promise.resolve({ data: rows.map((row) => ({ handle: row.username, published_at: row.updatedAt })), error: null });
                  },
                };
              },
            };
          },
        };
      },
      storage: { from: bucket },
    };
  }

  const privileged = makeRpc('legacy');
  const publicClient = makeRpc('public');
  const accountClient = makeRpc('account');

  // Real principal.ts is loaded; auth/server is mocked so Supabase is never contacted live.
  const sharedMocks = {
    '@/lib/auth/server': {
      publicDataClient: () => publicClient,
      privilegedDataClient: () => privileged,
      accountClient: async () => accountClient,
      verifiedAccount: async (_client, required = true) => {
        if (required) return null;
        return null;
      },
    },
    'next/headers': {
      cookies: async () => ({
        get: (name) => (name === 'flought_owner' ? { value: ownerToken } : undefined),
        getAll: () => [],
        set() {},
      }),
      headers: async () => ({ get: () => null }),
    },
  };

  const cache = new Map();
  const repos = {
    profiles: loadTs('src/lib/server/supabase/profiles.ts', sharedMocks, cache).supabaseProfiles,
    subscribers: loadTs('src/lib/server/supabase/subscribers.ts', sharedMocks, cache).supabaseSubscribers,
    assets: loadTs('src/lib/server/supabase/assets.ts', sharedMocks, cache).supabaseAssets,
  };

  return {
    memory,
    repos,
    ownerToken,
    legacyOwner,
    setOwnerToken(token) { ownerToken = token; },
    useLegacyOwner(owner, token) {
      legacyOwner = owner;
      ownerToken = token || ownerToken;
      activeOwner = owner;
    },
    useAccountOwner() { activeOwner = accountOwner; },
  };
}

module.exports = { createSupabaseHarness };
