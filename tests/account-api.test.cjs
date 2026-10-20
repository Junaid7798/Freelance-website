const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');
const ACCOUNT = '82d31e07-9b65-4410-aa13-18185a4cd901';

test('a first save without a prior GET retains the same browser owner in its cookie', async () => {
  const previous = [process.env.FLOUGHT_DATA_DIR, process.env.FLOUGHT_DATA_BACKEND];
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-first-save-'));
  delete process.env.FLOUGHT_DATA_BACKEND;
  try {
    const cache = new Map();
    const api = loadTs('src/app/api/profiles/route.ts', {}, cache);
    const profile = asFreeProfile({ ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, username: 'first-cookie-save' });
    const saved = await api.POST(new Request('https://flought.test/api/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://flought.test' }, body: JSON.stringify({ profile, publish: false, revision: 0 }) }));
    assert.equal(saved.status, 200);
    const cookie = saved.headers.get('set-cookie').split(';')[0];
    const reopened = await api.GET(new Request('https://flought.test/api/profiles?handle=first-cookie-save', { headers: { cookie } }));
    const data = await reopened.json();
    assert.equal(data.canEdit, true);
    assert.equal(data.profile.username, profile.username);
    assert.equal(data.recoveryScope, 'legacy');
  } finally {
    ['FLOUGHT_DATA_DIR', 'FLOUGHT_DATA_BACKEND'].forEach((key, index) => { if (previous[index] === undefined) delete process.env[key]; else process.env[key] = previous[index]; });
  }
});

test('account change between preflight and save is rejected before database mutation', async () => {
  let writes = 0;
  const api = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/auth/identity': { requestOwner: async () => 'account:' + ACCOUNT },
    '@/lib/server/config': { dataBackend: () => 'supabase', assertWritesEnabled() {} },
    '@/lib/server/profiles': { saveEditorProfile: async () => { writes++; } },
  });
  const profile = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  for (const expectedRecoveryScope of [undefined, 'legacy', 'account:other-account']) {
    const result = await api.POST(new Request('https://flought.test/api/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://flought.test' }, body: JSON.stringify({ profile, revision: 0, expectedRecoveryScope }) }));
    assert.equal(result.status, 409);
  }
  assert.equal(writes, 0);
});

test('legacy claim binds both verified identity and the actual owner cookie, never input hashes', async () => {
  const calls = [];
  const cookie = 'b'.repeat(64);
  const http = loadTs('src/lib/server/http.ts');
  const expected = http.ownerSession(new Request('https://flought.test', { headers: { cookie: 'flought_owner=' + cookie } })).owner;
  const api = loadTs('src/app/api/account/claim/route.ts', {
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => ({ id: ACCOUNT, confirmed: true }), privilegedDataClient: () => ({ rpc: async (name, args) => { calls.push({ name, args }); return { data: { claimed: true }, error: null }; } }) },
    '@/lib/server/config': { dataBackend: () => 'supabase', assertWritesEnabled() {} },
  });
  const absent = await api.POST(new Request('https://flought.test/api/account/claim', { method: 'POST', headers: { Origin: 'https://flought.test' } }));
  assert.equal(absent.status, 403);
  assert.equal(calls.length, 0);
  const result = await api.POST(new Request('https://flought.test/api/account/claim', { method: 'POST', headers: { cookie: 'flought_owner=' + cookie, 'Content-Type': 'application/json', Origin: 'https://flought.test' }, body: JSON.stringify({ p_user_id: 'attacker', p_legacy_hash: 'forged' }) }));
  assert.equal(result.status, 200);
  assert.equal(calls[0].args.p_user_id, ACCOUNT);
  assert.equal(calls[0].args.p_legacy_hash, expected);
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
});

test('private media is not shared-cacheable', async () => {
  const api = loadTs('src/app/api/assets/[id]/route.ts', { '@/lib/server/assets': { readImage: async () => ({ bytes: new Uint8Array([1, 2]), mime: 'image/png', isPublic: false }) } });
  const result = await api.GET(new Request('https://flought.test/api/assets/test'), { params: Promise.resolve({ id: 'test' }) });
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.equal(result.headers.get('vary'), 'Cookie');
  assert.equal(result.headers.get('x-content-type-options'), 'nosniff');
});
