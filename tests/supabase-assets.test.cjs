const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const ACCOUNT = '82d31e07-9b65-4410-aa13-18185a4cd901';
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]);

function repository(discard) {
  const actions = [];
  const service = { rpc: async (name, args) => {
    actions.push(name);
    if (name === 'discard_failed_asset') return { data: discard, error: null };
    return { data: { id: args.p_id, objectPath: 'assets/' + args.p_id, mime: 'image/png', byteSize: PNG.length }, error: null };
  }, storage: { from: () => ({ upload: async () => { actions.push('upload'); return { error: { message: 'failed' } }; }, remove: async () => { actions.push('remove'); return { error: null }; } }) } };
  const mocks = { '@/lib/auth/server': { accountClient: async () => service, privilegedDataClient: () => service, publicDataClient: () => service, verifiedAccount: async () => ({ id: ACCOUNT, confirmed: true }) } };
  return { ...loadTs('src/lib/server/supabase/assets.ts', mocks), actions };
}

test('failed image upload never removes bytes after concurrent publication retains metadata', async () => {
  const { supabaseAssets, actions } = repository(false);
  await assert.rejects(() => supabaseAssets.storeImage(PNG, 'account:' + ACCOUNT), /Could not upload/);
  assert.deepEqual(actions, ['account_register_asset', 'upload', 'discard_failed_asset']);
});

test('failed upload removes bytes only after its unreferenced metadata is atomically discarded', async () => {
  const { supabaseAssets, actions } = repository(true);
  await assert.rejects(() => supabaseAssets.storeImage(PNG, 'account:' + ACCOUNT), /Could not upload/);
  assert.deepEqual(actions, ['account_register_asset', 'upload', 'discard_failed_asset', 'remove']);
});

test('invalid image bytes fail before account or storage access', async () => {
  const { supabaseAssets, actions } = repository(true);
  await assert.rejects(() => supabaseAssets.storeImage(new Uint8Array([1]), 'account:' + ACCOUNT), /JPEG/);
  assert.equal(actions.length, 0);
});
