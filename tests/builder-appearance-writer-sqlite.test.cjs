const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

// Same local-only writer path as builder-layout-writer-sqlite.test.cjs. The server gate is exercised, not changed.
const KEYS = ['FLOUGHT_DATA_DIR', 'MIN_WRITER_VERSION', 'LAYOUT_COMMERCE_WRITES_ENABLED', 'BUILDER_LAYOUT_WRITES_ENABLED'];
const placement = { xPercent: 10, yPx: 20, widthPercent: 50, minHeightPx: 90, rotation: 0, layer: 1 };
const section = { id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' };
const appearance = () => ({ version: 1,
  blocks: [{ blockId: 'one', style: { surface: 'inverse', fill: '#1a2b3c', ink: 'page', radius: 'l', padding: 'm', titleCase: 'upper' } }],
  sections: [{ sectionId: 'first', style: { divider: 'top', accentRule: true, fill: 'muted' } }],
  header: { nameScale: 'xl' }, presets: [{ id: 'loud', name: 'Loud', style: { shadow: 'hard' } }] });

function setup() {
  const saved = Object.fromEntries(KEYS.map(key => [key, process.env[key]]));
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-appearance-writer-'));
  const cache = new Map();
  const mocks = { '@/lib/auth/identity': { requestOwner: async () => 'owner-a' }, '@/lib/server/config': { dataBackend: () => 'sqlite', assertWritesEnabled() {} } };
  const route = loadTs('src/app/api/profiles/route.ts', mocks, cache);
  const profiles = loadTs('src/lib/server/profiles.ts', mocks, cache);
  const source = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const styled = () => asFreeProfile({ ...source, username: 'appearance-writer', blocks: [{ id: 'one', type: 'link', title: 'One', destinationUrl: 'https://example.com/one', sortOrder: 0, isActive: true, metadata: { section: 'first' } }],
    pageLayout: { version: 2, enabled: true, sections: [section], canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'one', desktop: placement }] }] }, appearance: appearance() } });
  const config = values => { for (const key of KEYS.slice(1)) delete process.env[key]; Object.assign(process.env, values); };
  const post = (profile, { writer = '2', revision = 0, publish = false } = {}) => route.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', 'X-Flought-Writer': writer },
    body: JSON.stringify({ profile, revision, publish, expectedRecoveryScope: 'legacy' }) }));
  const get = () => route.GET(new Request('https://flought.test/api/profiles?handle=appearance-writer'));
  const restore = () => { for (const key of KEYS) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]; } };
  return { profiles, styled, config, post, get, restore };
}
const on = { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true', BUILDER_LAYOUT_WRITES_ENABLED: 'true' };
const layoutOf = profile => JSON.parse(JSON.stringify(profile.pageLayout));

test('with the capability off a styled freeform draft is a 409 and nothing is stored', async () => {
  const t = setup();
  try {
    for (const config of [{}, { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true' }, { ...on, BUILDER_LAYOUT_WRITES_ENABLED: 'false' }]) {
      t.config(config);
      assert.equal((await t.post(t.styled())).status, 409, JSON.stringify(config));
      assert.equal((await t.get().then(response => response.json())).profile, null);
    }
  } finally { t.restore(); }
});

test('with the capability on, appearance saves, publishes and reloads exactly, and the draft stays private until publish', async () => {
  const t = setup();
  try {
    t.config(on);
    const draft = await t.post(t.styled());
    assert.equal(draft.status, 200);
    assert.equal(await t.profiles.getPublishedProfile('appearance-writer'), null, 'a draft is private');
    const reloaded = await t.get().then(response => response.json());
    assert.deepEqual(layoutOf(reloaded.profile), layoutOf(t.styled()), 'canvas and appearance both round-trip');
    const published = await t.post(reloaded.profile, { revision: reloaded.revision, publish: true });
    assert.equal(published.status, 200);
    const live = await t.profiles.getPublishedProfile('appearance-writer');
    assert.deepEqual(layoutOf(live), layoutOf(t.styled()));
    assert.deepEqual(JSON.parse(JSON.stringify(live.pageLayout.appearance)), appearance());

    // Styling changed in the draft is not public until publish.
    const current = await published.json();
    const changed = layoutOf(current.profile);
    changed.appearance.blocks[0].style.radius = 'none';
    const saved = await t.post({ ...current.profile, pageLayout: changed }, { revision: current.revision });
    assert.equal(saved.status, 200);
    assert.equal((await t.profiles.getPublishedProfile('appearance-writer')).pageLayout.appearance.blocks[0].style.radius, 'l');
  } finally { t.restore(); }
});

test('invalid or dangling appearance is a 400 before storage, whatever the capability', async () => {
  const t = setup();
  try {
    t.config(on);
    const hostile = [
      value => { value.pageLayout.appearance.blocks[0].style.fill = 'red;}x{'; },
      value => { value.pageLayout.appearance.blocks[0].style.fill = '#ABCDEF'; },
      value => { value.pageLayout.appearance.blocks[0].blockId = 'missing'; },
      value => { value.pageLayout.appearance.sections[0].sectionId = 'missing'; },
      value => { value.pageLayout.appearance.blocks[0].style.opacity = 'm'; },
      value => { value.pageLayout.appearance.blocks.push(structuredClone(value.pageLayout.appearance.blocks[0])); },
      value => { value.pageLayout.appearance.version = 2; },
      value => { value.pageLayout.appearance.presets[0].name = ' padded '; },
      value => { value.pageLayout = { version: 1, enabled: true, sections: [section], appearance: value.pageLayout.appearance }; },
    ];
    for (const [index, mutate] of hostile.entries()) {
      const profile = t.styled();
      mutate(profile);
      assert.equal((await t.post(profile)).status, 400, `case ${index}`);
      assert.equal((await t.get().then(response => response.json())).profile, null, `case ${index} stored nothing`);
    }
  } finally { t.restore(); }
});

test('a flow-only save cannot keep appearance: the explicit return to flow removes it, and nothing is silently dropped', async () => {
  const t = setup();
  try {
    t.config(on);
    const saved = await (await t.post(t.styled())).json();
    const flow = { ...saved.profile, pageLayout: { version: 1, enabled: true, sections: [section] } };
    const response = await t.post(flow, { revision: saved.revision });
    assert.equal(response.status, 200);
    const after = await t.get().then(result => result.json());
    assert.equal(after.profile.pageLayout.version, 1);
    assert.equal(Object.hasOwn(after.profile.pageLayout, 'appearance'), false);
  } finally { t.restore(); }
});
