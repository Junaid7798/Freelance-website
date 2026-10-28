const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const base = () => ({ id: 'owned-id', username: 'writer', bio: 'Before', blocks: [{ id: 'ordinary', title: 'Link' }] });
const featured = () => ({ ...base(), pageLayout: { version: 1, enabled: false }, commerce: { disclosureText: 'Affiliate links' },
  blocks: [{ id: 'product', metadata: { product: { relationship: 'affiliate', name: 'Book' }, section: 'shop', span: 2 } }, ...base().blocks] });

function harness({ backend = 'sqlite', minimum = '1', enabled = false, previous = featured(), canEdit = true } = {}) {
  const calls = { reads: [], writes: 0 };
  const env = { MIN_WRITER_VERSION: minimum, LAYOUT_COMMERCE_WRITES_ENABLED: String(enabled) };
  const api = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/validation/profile': { validateProfile: value => value },
    '@/lib/auth/identity': { requestOwner: async () => 'owner' },
    '@/lib/server/config': { dataBackend: () => backend, assertWritesEnabled() {} },
    '@/lib/server/profiles': {
      getEditorProfile: async (handle, owner) => { calls.reads.push({ handle, owner }); return { profile: previous, canEdit, revision: previous ? 2 : 0 }; },
      saveEditorProfile: async (profile, owner, published) => { calls.writes++; return { profile, canEdit: true, revision: 3, published }; },
    },
    __globals: { process: { env } },
  });
  const post = (profile, extra = {}) => api.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', 'X-Flought-Writer': '1' },
    body: JSON.stringify({ profile, revision: 2, expectedRecoveryScope: 'legacy', ...extra }),
  }));
  return { calls, post, get: () => api.GET(new Request('https://flought.test/api/profiles?handle=writer')) };
}

test('capability requires both explicit enablement and minimum version one', async () => {
  for (const [minimum, enabled, expected] of [['0', true, false], ['1', true, true], ['1', false, false], ['bad', true, false]]) {
    const view = harness({ minimum, enabled });
    assert.equal((await (await view.get()).json()).layoutCommerceWritesEnabled, expected);
  }
});

test('both backend paths allow ordinary edits and publishing unchanged feature data during rollback', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    const view = harness({ backend });
    const changed = featured(); changed.bio = 'After'; changed.blocks.reverse(); changed.blocks[0].title = 'Changed';
    for (const publish of [false, true]) {
      const response = await view.post(changed, { publish });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).layoutCommerceWritesEnabled, false);
    }
    assert.equal(view.calls.writes, 2);
  }
});

test('rollback rejects protected additions, edits, removals and deletion of product blocks', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    for (const mutate of [p => delete p.pageLayout, p => delete p.commerce, p => p.blocks.shift(),
      p => delete p.blocks[0].metadata.span, p => p.blocks[0].metadata.section = 'new',
      p => p.blocks[0].metadata.product.name = 'Changed']) {
      const view = harness({ backend }); const changed = featured(); mutate(changed);
      assert.equal((await view.post(changed)).status, 409);
      assert.equal(view.calls.writes, 0);
    }
    const withShop = featured();
    withShop.themeConfig = { ...withShop.themeConfig, productView: 'showcase' };
    const strip = harness({ backend, previous: withShop });
    const cleared = { ...withShop, themeConfig: { ...withShop.themeConfig } };
    delete cleared.themeConfig.productView;
    assert.equal((await strip.post(cleared)).status, 409);
    const view = harness({ backend, previous: base() });
    assert.equal((await view.post(featured())).status, 409);
  }
});

test('enabled writes bypass comparison, while initial legacy mode avoids extra reads', async () => {
  const enabled = harness({ enabled: true });
  assert.equal((await enabled.post(base())).status, 200);
  assert.equal(enabled.calls.reads.length, 0);
  const legacy = harness({ minimum: '0' });
  assert.equal((await legacy.post(base())).status, 200);
  assert.equal((await legacy.post(featured())).status, 409);
  assert.equal(legacy.calls.reads.length, 0);
});

test('request capabilities cannot turn on protected writes or bypass the minimum', async () => {
  for (const options of [{ enabled: false }, { enabled: true, minimum: '0' }]) {
    const view = harness(options);
    assert.equal((await view.post(base(), { layoutCommerceWritesEnabled: true, LAYOUT_COMMERCE_WRITES_ENABLED: true })).status,
      options.minimum === '0' ? 200 : 409);
    assert.equal((await view.post(featured(), { pageLayout: {}, layoutCommerceWritesEnabled: true, revision: 0 })).status,
      options.minimum === '0' ? 409 : 200);
  }
});

test('rename comparison uses a safe source handle and fails closed without its owned baseline', async () => {
  const renamed = { ...featured(), username: 'renamed' };
  const view = harness();
  assert.equal((await view.post(renamed, { sourceHandle: 'writer' })).status, 200);
  assert.deepEqual(view.calls.reads, [{ handle: 'writer', owner: 'owner' }]);
  for (const options of [{ previous: null }, { canEdit: false }, { previous: { ...featured(), id: 'another' } }]) {
    const denied = harness(options);
    const response = await denied.post(renamed);
    assert.equal(response.status, 409);
    assert.doesNotMatch(JSON.stringify(await response.json()), /Affiliate|Book|another/);
    assert.equal(denied.calls.writes, 0);
  }
  assert.equal((await harness().post(renamed, { sourceHandle: '../writer' })).status, 400);
});
