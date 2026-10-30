const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const base = () => ({ id: 'owned-id', username: 'writer', bio: 'Before', blocks: [{ id: 'ordinary', title: 'Link' }] });
const featured = () => ({ ...base(), pageLayout: { version: 1, enabled: false }, commerce: { disclosureText: 'Affiliate links' },
  blocks: [{ id: 'product', metadata: { product: { relationship: 'affiliate', name: 'Book' }, section: 'shop', span: 2 } }, ...base().blocks] });

function harness({ backend = 'sqlite', minimum = '1', enabled = false, builder, writer = '1', previous = featured(), canEdit = true, stored, schemaVersion = 2 } = {}) {
  const calls = { reads: [], finds: [], writes: 0, schemaReads: 0 };
  const env = { MIN_WRITER_VERSION: minimum, LAYOUT_COMMERCE_WRITES_ENABLED: String(enabled), ...(builder === undefined ? {} : { BUILDER_LAYOUT_WRITES_ENABLED: String(builder) }) };
  const api = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/validation/profile': { validateProfile: value => value },
    '@/lib/auth/identity': { requestOwner: async () => 'owner' },
    '@/lib/server/config': { dataBackend: () => backend, assertWritesEnabled() {} },
    '@/lib/auth/server': { privilegedDataClient: () => ({ rpc: async () => { calls.schemaReads++; return typeof schemaVersion === 'function' ? schemaVersion() : { data: schemaVersion, error: null }; } }) },
    '@/lib/server/profiles': {
      findStoredProfile: async (id, owner, handles) => { calls.finds.push({ id, owner, handles }); if (stored) return stored; return previous && previous.id === id && canEdit ? { kind: 'readable', editor: { profile: previous, canEdit, revision: 2 } } : { kind: 'none' }; },
      getEditorProfile: async (handle, owner) => { calls.reads.push({ handle, owner }); return { profile: previous, canEdit, revision: previous ? 2 : 0 }; },
      saveEditorProfile: async (profile, owner, published) => { calls.writes++; return { profile, canEdit: true, revision: 3, published }; },
    },
    __globals: { process: { env } },
  });
  const post = (profile, extra = {}) => api.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', ...(writer === null ? {} : { 'X-Flought-Writer': writer }) },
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

test('builder layouts cannot be written while builder support is incomplete', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    for (const enabled of [false, true]) {
      const view = harness({ backend, enabled });
      const profile = { ...base(), pageLayout: { version: 2, enabled: true } };
      assert.equal((await view.post(profile)).status, 409);
      assert.equal(view.calls.writes, 0);
    }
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

test('enabled writes bypass the protected comparison, while initial legacy mode avoids extra reads', async () => {
  const enabled = harness({ enabled: true });
  assert.equal((await enabled.post(base())).status, 200);
  assert.equal(enabled.calls.finds.length, 1, 'one read only guards a saved builder layout from a writer that cannot see it');
  assert.equal(enabled.calls.reads.length, 0);
  const current = harness({ enabled: true, minimum: '2', builder: true, writer: '2' });
  assert.equal((await current.post(base())).status, 200);
  assert.equal(current.calls.reads.length + current.calls.finds.length, 0, 'a compatible writer on an enabled server needs no read');
  const legacy = harness({ minimum: '0' });
  assert.equal((await legacy.post(base())).status, 200);
  assert.equal((await legacy.post(featured())).status, 409);
  assert.equal(legacy.calls.finds.length, 2, 'only the saved-builder-layout guard reads; the protected comparison does not');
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

const v2 = () => ({ ...base(), blocks: [{ id: 'ordinary', title: 'Link' }], pageLayout: { version: 2, enabled: true, sections: [{ id: 'first' }],
  canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'ordinary', desktop: { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 80, rotation: 0, layer: 0 } }] }] } } });
const storedV2 = () => v2();
const open = (extra = {}) => ({ enabled: true, minimum: '2', builder: true, writer: '2', ...extra });
const message = async response => (await response.json()).error;

test('builder capability needs its flag, minimum writer two and the layout/commerce capability, and defaults off', async () => {
  for (const [options, expected] of [[{ enabled: true, minimum: '2' }, false], [open(), true], [open({ builder: false }), false],
    [open({ minimum: '1' }), false], [open({ minimum: '0' }), false], [open({ minimum: 'bad' }), false], [open({ enabled: false }), false]]) {
    const view = harness(options);
    assert.equal((await (await view.get()).json()).builderLayout, expected, JSON.stringify(options));
  }
});

test('version 2 saves are refused unless the capability, minimum two and a version two writer all hold', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    const refused = [open({ backend, builder: undefined }), open({ backend, builder: false }), open({ backend, minimum: '1' }),
      open({ backend, minimum: '0', writer: '2' }), open({ backend, enabled: false })];
    for (const options of refused) {
      const view = harness(options);
      const response = await view.post(v2());
      assert.equal(response.status, 409, JSON.stringify(options));
      assert.match(await message(response), /Freeform placement saving is not available yet/);
      assert.equal(view.calls.writes, 0);
    }
    const old = harness(open({ backend, writer: '1' }));
    const reload = await old.post(v2());
    assert.equal(reload.status, 426, 'minimum two turns older tabs away before any work');
    assert.equal((await reload.json()).code, 'studio_reload_required');
    for (const writer of [null, '0']) assert.equal((await harness(open({ backend, writer })).post(v2())).status, 426);
    const allowed = harness(open({ backend }));
    const response = await allowed.post(v2());
    assert.equal(response.status, 200);
    assert.equal((await response.json()).builderLayout, true);
    assert.equal(allowed.calls.writes, 1);
    assert.equal(allowed.calls.reads.length, 0);
  }
});

test('a writer below version two cannot save a version 2 body even if the minimum was lowered', async () => {
  const view = harness(open({ minimum: '1', writer: '1', builder: true }));
  const response = await view.post(v2());
  assert.equal(response.status, 409);
  assert.match(await message(response), /not available yet/);
  assert.equal(view.calls.writes, 0);
});

test('an older writer cannot replace a saved builder layout with a body that drops the canvas', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    for (const options of [{ minimum: '0' }, { minimum: '1' }, { minimum: '1', enabled: true }, { minimum: '2', enabled: true, builder: false, writer: '1' }]) {
      const view = harness({ backend, writer: '1', previous: storedV2(), ...options });
      for (const body of [base(), { ...base(), pageLayout: { version: 1, enabled: true, sections: [{ id: 'first' }] } }]) {
        const response = await view.post({ ...body, id: 'owned-id' });
        assert.equal(response.status, 426, JSON.stringify({ backend, options }));
        const data = await response.json();
        assert.equal(data.code, 'studio_reload_required');
        assert.match(data.error, /Reload this page/);
      }
      assert.equal(view.calls.writes, 0, 'nothing reaches either backend');
    }
  }
});

test('a current writer is also stopped from dropping a saved builder layout while the capability is off, and may return to flow when it is on', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    const off = harness({ backend, writer: '2', previous: storedV2(), minimum: '1', enabled: true });
    const response = await off.post({ ...base(), id: 'owned-id' });
    assert.equal(response.status, 409);
    assert.match(await message(response), /cannot be saved right now/);
    assert.equal(off.calls.writes, 0);
    const on = harness({ ...open({ backend }), previous: storedV2() });
    assert.equal((await on.post({ ...base(), id: 'owned-id', pageLayout: { version: 1, enabled: true, sections: [{ id: 'first' }] } })).status, 200);
    assert.equal(on.calls.writes, 1);
    assert.equal(on.calls.reads.length + on.calls.finds.length, 0, 'an explicit return to flow from a compatible writer needs no baseline read');
  }
});

test('the saved-layout guard ignores new profiles and other profiles, and fails closed if the baseline cannot be read', async () => {
  const fresh = harness({ minimum: '0', writer: '1', previous: storedV2() });
  assert.equal((await fresh.post(base(), { revision: 0 })).status, 200);
  assert.equal(fresh.calls.reads.length + fresh.calls.finds.length, 0);
  const other = harness({ minimum: '0', writer: '1', previous: { ...storedV2(), id: 'another' } });
  assert.equal((await other.post(base())).status, 200);
  const ordinary = harness({ minimum: '0', writer: '1', previous: base() });
  assert.equal((await ordinary.post({ ...base(), bio: 'Changed' })).status, 200);
});

test('a stored page that cannot be read or validated is never replaced by a writer that cannot see it, on either backend', async () => {
  const unreadable = { kind: 'unreadable' };
  for (const backend of ['sqlite', 'supabase']) {
    for (const options of [{ minimum: '0', writer: '1' }, { minimum: '1', writer: '1' }, { minimum: '1', enabled: true, writer: '1' }, { minimum: '1', enabled: true, writer: '2' },
      { minimum: '2', enabled: true, builder: false, writer: '2' }, { minimum: '0', writer: '0' }]) {
      const view = harness({ backend, stored: unreadable, ...options });
      const response = await view.post({ ...base(), bio: 'Changed' });
      assert.equal(response.status, 409, JSON.stringify({ backend, options }));
      assert.match(await message(response), /saved page could not be read.*Reload before saving again.*unsaved edits are kept/);
      assert.equal(view.calls.writes, 0);
      assert.equal(view.calls.finds.length, 1);
    }
    // A compatible writer on an enabled server may repair the page, so it is not locked out.
    const repair = harness({ ...open({ backend }), stored: unreadable });
    assert.equal((await repair.post({ ...base(), bio: 'Repaired' })).status, 200);
    assert.equal(repair.calls.writes, 1);
    // New profiles have nothing stored to protect.
    const fresh = harness({ backend, stored: unreadable, minimum: '0', writer: '1' });
    assert.equal((await fresh.post(base(), { revision: 0 })).status, 200);
    assert.equal(fresh.calls.finds.length, 0);
  }
});

test('the stored page is looked up by profile id with the source handle and the new username as hints', async () => {
  const view = harness({ minimum: '0', writer: '1' });
  assert.equal((await view.post({ ...base(), username: 'renamed' }, { sourceHandle: 'writer' })).status, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(view.calls.finds)), [{ id: 'owned-id', owner: 'owner', handles: ['writer', 'renamed'] }]);
  const bare = harness({ minimum: '0', writer: '1' });
  assert.equal((await bare.post(base())).status, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(bare.calls.finds)), [{ id: 'owned-id', owner: 'owner', handles: ['writer'] }]);
});
