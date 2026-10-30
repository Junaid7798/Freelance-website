const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

const KEYS = ['FLOUGHT_DATA_DIR', 'MIN_WRITER_VERSION', 'LAYOUT_COMMERCE_WRITES_ENABLED', 'BUILDER_LAYOUT_WRITES_ENABLED'];
const placement = { xPercent: 10, yPx: 20, widthPercent: 50, minHeightPx: 90, rotation: 0, layer: 1 };
const section = { id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' };

function setup() {
  const saved = Object.fromEntries(KEYS.map(key => [key, process.env[key]]));
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-builder-writer-'));
  const cache = new Map();
  const mocks = { '@/lib/auth/identity': { requestOwner: async () => 'owner-a' }, '@/lib/server/config': { dataBackend: () => 'sqlite', assertWritesEnabled() {} } };
  const route = loadTs('src/app/api/profiles/route.ts', mocks, cache);
  const profiles = loadTs('src/lib/server/profiles.ts', mocks, cache);
  const source = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const freeform = () => asFreeProfile({ ...source, username: 'builder-writer', blocks: [{ id: 'one', type: 'link', title: 'One', destinationUrl: 'https://example.com/one', sortOrder: 0, isActive: true, metadata: { section: 'first' } }],
    pageLayout: { version: 2, enabled: true, sections: [section], canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'one', desktop: placement }] }] } } });
  const config = values => { for (const key of KEYS.slice(1)) delete process.env[key]; Object.assign(process.env, values); };
  const post = (profile, { writer, revision = 0, publish = false } = {}) => route.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', ...(writer === undefined ? {} : { 'X-Flought-Writer': writer }) },
    body: JSON.stringify({ profile, revision, publish, expectedRecoveryScope: 'legacy' }) }));
  const get = () => route.GET(new Request('https://flought.test/api/profiles?handle=builder-writer'));
  const restore = () => { for (const key of KEYS) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]; } };
  return { profiles, freeform, config, post, get, restore };
}
const on = { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true', BUILDER_LAYOUT_WRITES_ENABLED: 'true' };
const canvasOf = profile => JSON.parse(JSON.stringify(profile.pageLayout.canvas));

test('with the capability off a version 2 save is a 409 and nothing is stored', () => {
  const t = setup();
  return (async () => {
    try {
      for (const config of [{}, { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true' }, { ...on, BUILDER_LAYOUT_WRITES_ENABLED: 'false' }, { ...on, MIN_WRITER_VERSION: '1' }]) {
        t.config(config);
        const response = await t.post(t.freeform(), { writer: '2' });
        assert.equal(response.status, 409, JSON.stringify(config));
        assert.equal((await t.get().then(r => r.json())).profile, null);
      }
    } finally { t.restore(); }
  })();
});

test('capability on, minimum two and writer two: a freeform draft saves, publishes and round-trips; older writers cannot clobber it', async () => {
  const t = setup();
  try {
    t.config(on);
    assert.equal((await t.get().then(r => r.json())).builderLayout, true);
    const draft = await t.post(t.freeform(), { writer: '2' });
    assert.equal(draft.status, 200);
    const saved = await draft.json();
    assert.equal(saved.builderLayout, true);
    assert.equal(saved.profile.pageLayout.version, 2);
    assert.equal(await t.profiles.getPublishedProfile('builder-writer'), null, 'a draft is private');
    const reloaded = await t.get().then(r => r.json());
    assert.deepEqual(canvasOf(reloaded.profile), canvasOf(t.freeform()));
    const published = await t.post(reloaded.profile, { writer: '2', revision: reloaded.revision, publish: true });
    assert.equal(published.status, 200);
    const live = await t.profiles.getPublishedProfile('builder-writer');
    assert.deepEqual(canvasOf(live), canvasOf(t.freeform()));
    const current = await published.json();

    // An old tab (writer 1) and a client of an unknown version are turned away while the minimum is two.
    for (const writer of ['1', '0', undefined]) {
      const stripped = { ...current.profile, pageLayout: undefined, bio: 'Old tab edit' };
      assert.equal((await t.post(stripped, { writer, revision: current.revision, publish: true })).status, 426);
    }
    // Rollback of the minimum and the flag must not let a v1 body that drops the canvas overwrite the saved layout.
    t.config({ LAYOUT_COMMERCE_WRITES_ENABLED: 'true', MIN_WRITER_VERSION: '1' });
    for (const writer of ['1', '2']) {
      const stripped = { ...current.profile, pageLayout: { version: 1, enabled: true, sections: [section] }, bio: 'Old tab edit' };
      const response = await t.post(stripped, { writer, revision: current.revision });
      assert.equal(response.status, writer === '1' ? 426 : 409);
      if (writer === '1') assert.equal((await response.json()).code, 'studio_reload_required');
    }
    const after = await t.get().then(r => r.json());
    assert.equal(after.revision, current.revision, 'no write reached the repository');
    assert.deepEqual(canvasOf(after.profile), canvasOf(t.freeform()));
    assert.equal(after.profile.bio, t.freeform().bio);

    // With the capability back on, a compatible writer can deliberately return the page to flow, and that is a valid v1 save.
    t.config(on);
    const flow = await t.post({ ...after.profile, pageLayout: { version: 1, enabled: true, sections: [section] } }, { writer: '2', revision: after.revision });
    assert.equal(flow.status, 200);
    assert.equal((await flow.json()).profile.pageLayout.version, 1);
  } finally { t.restore(); }
});

test('a version 2 body with a stale canvas reference is rejected with a validation error before storage', async () => {
  const t = setup();
  try {
    t.config(on);
    const bad = t.freeform();
    bad.pageLayout.canvas.sections[0].elements[0].blockId = 'missing';
    assert.equal((await t.post(bad, { writer: '2' })).status, 400);
    assert.equal((await t.get().then(r => r.json())).profile, null);
  } finally { t.restore(); }
});
