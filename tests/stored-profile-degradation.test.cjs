const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { builderProfile } = require('./builder-profile-fixture.cjs');

const globals = { crypto, structuredClone };
const { validateProfile, validateStoredProfile } = loadTs('src/lib/validation/profile.ts', { __globals: globals });
const plain = value => JSON.parse(JSON.stringify(value));
const ACCOUNT = '82d31e07-9b65-4410-aa13-18185a4cd901';

const valid = () => ({ ...builderProfile(), id: 'builder-id', username: 'builder-page' });
const staleCanvas = () => { const profile = valid(); profile.pageLayout.canvas.sections[0].elements[0].blockId = 'missing'; return profile; };
const badAppearance = () => ({ ...valid(), pageLayout: { ...valid().pageLayout, appearance: { version: 1, blocks: [{ blockId: 'missing', style: {} }], sections: [], presets: [] } } });

async function captureWarnings(callback) {
  const warnings = [];
  const real = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try { return { result: await callback(), warnings }; } finally { console.warn = real; }
}

test('a valid stored profile is read exactly as before', () => {
  const read = validateStoredProfile(valid());
  assert.equal(read.layoutDegraded, false);
  assert.deepEqual(plain(read.profile), plain(validateProfile(valid())));
  assert.equal(read.profile.pageLayout.version, 2);
});

test('a profile invalid only because of its layout is served as a responsive flow, or with no layout, never discarded', () => {
  for (const bad of [staleCanvas(), badAppearance()]) {
    const read = validateStoredProfile(bad);
    assert.equal(read.layoutDegraded, true);
    assert.equal(read.profile.pageLayout.version, 1, 'canvas and appearance are dropped, sections kept');
    assert.deepEqual(plain(read.profile.pageLayout.sections.map(item => item.id)), ['first']);
    assert.equal(Object.hasOwn(read.profile.pageLayout, 'canvas'), false);
    assert.equal(Object.hasOwn(read.profile.pageLayout, 'appearance'), false);
    assert.deepEqual(plain(read.profile.blocks.map(item => item.id)), ['one']);
    assert.equal(read.profile.displayName, 'Builder creator');
  }
  const unusable = { ...valid(), pageLayout: { version: 2, enabled: true, sections: [] } };
  const none = validateStoredProfile(unusable);
  assert.equal(none.layoutDegraded, true);
  assert.equal(none.profile.pageLayout, undefined, 'a layout that cannot be salvaged renders as the legacy page');
  const orphan = valid();
  orphan.blocks[0].metadata.section = 'gone';
  assert.equal(validateStoredProfile(orphan).profile.pageLayout.version, 1);
});

test('anything else that is invalid, and layouts from a newer Studio, still fail instead of being dropped', () => {
  assert.throws(() => validateStoredProfile({ ...staleCanvas(), displayName: '' }), /display name/);
  assert.throws(() => validateStoredProfile({ ...valid(), username: '!!' , pageLayout: undefined }), /handle/);
  assert.throws(() => validateStoredProfile({ ...valid(), pageLayout: { ...valid().pageLayout, version: 3 } }), /newer layout/);
  assert.throws(() => validateStoredProfile(null), /Invalid profile/);
  const bad = valid();
  delete bad.pageLayout;
  bad.socials = 'nope';
  assert.throws(() => validateStoredProfile(bad));
});

function supabaseRepository({ results, userId = ACCOUNT }) {
  const calls = [];
  const queue = [...results];
  const client = { rpc: async (name, args) => {
    calls.push({ name, args });
    const next = typeof queue[0] === 'function' ? queue[0](args) : queue.length > 1 ? queue.shift() : queue[0];
    return { data: next, error: null };
  } };
  const mocks = { '@/lib/auth/server': { publicDataClient: () => client, privilegedDataClient: () => client, accountClient: async () => client, verifiedAccount: async () => ({ id: userId, confirmed: true }) }, __globals: globals };
  return { ...loadTs('src/lib/server/supabase/profiles.ts', mocks), calls };
}
const envelope = (profile, extra = {}) => ({ profile, revision: 4, published: true, isPublishedVersion: false, canEdit: true, ...extra });

test('Supabase reads degrade a broken layout with a warning instead of a 404 or a failed editor', async () => {
  const published = supabaseRepository({ results: [plain(staleCanvas())] });
  const { result, warnings } = await captureWarnings(() => published.supabaseProfiles.getPublishedProfile('builder-page'));
  assert.ok(result, 'the public page renders');
  assert.equal(result.pageLayout.version, 1);
  assert.deepEqual(plain(result.blocks.map(item => item.id)), ['one']);
  assert.ok(warnings.some(line => /\[profile-read\].*builder-id/.test(line)), warnings.join('\n'));
  const broken = supabaseRepository({ results: [{ ...plain(valid()), displayName: '' }] });
  assert.equal(await broken.supabaseProfiles.getPublishedProfile('builder-page'), null, 'a profile broken beyond its layout is still not served');

  const editor = supabaseRepository({ results: [envelope(plain(staleCanvas()))] });
  const read = await captureWarnings(() => editor.supabaseProfiles.getEditorProfile('builder-page', 'account:' + ACCOUNT));
  assert.equal(read.result.layoutDegraded, true);
  assert.equal(read.result.profile.pageLayout.version, 1);
  assert.equal(read.result.revision, 4);
  assert.equal(read.result.canEdit, true);
  assert.equal(read.warnings.length, 1);

  const fine = supabaseRepository({ results: [envelope(plain(valid()))] });
  const normal = await fine.supabaseProfiles.getEditorProfile('builder-page', 'account:' + ACCOUNT);
  assert.equal(Object.hasOwn(normal, 'layoutDegraded'), false, 'valid rows are unchanged');
  assert.equal(normal.profile.pageLayout.version, 2);
});

test('Supabase stored lookup matches on the stored id and reports unreadable rows instead of hiding them', async () => {
  const owner = 'account:' + ACCOUNT;
  const none = supabaseRepository({ results: [envelope(null, { revision: 0 })] });
  assert.deepEqual(plain(await none.supabaseProfiles.findStoredProfile('builder-id', owner, ['old', 'builder-page'])), { kind: 'none' });
  assert.deepEqual(none.calls.map(call => call.args.p_handle), ['old', 'builder-page', undefined], 'hints first, then the latest page of the account');

  const readable = supabaseRepository({ results: [envelope(plain(valid()))] });
  const found = await readable.supabaseProfiles.findStoredProfile('builder-id', owner, ['builder-page']);
  assert.equal(found.kind, 'readable');
  assert.equal(found.editor.profile.pageLayout.version, 2);
  assert.equal(readable.calls.length, 1);

  const renamed = supabaseRepository({ results: [envelope(plain({ ...valid(), id: 'other-id' })), envelope(plain({ ...valid(), id: 'other-id' })), envelope(plain(valid()))] });
  assert.equal((await renamed.supabaseProfiles.findStoredProfile('builder-id', owner, ['old', 'newer'])).kind, 'readable', 'found as the latest page although the hints pointed elsewhere');

  const unreadable = supabaseRepository({ results: [envelope(plain(staleCanvas()))] });
  assert.deepEqual(plain(await unreadable.supabaseProfiles.findStoredProfile('builder-id', owner, ['builder-page'])), { kind: 'unreadable' }, 'strict: a degradable layout is still unreadable');
  const noId = supabaseRepository({ results: [envelope({ username: 'builder-page', displayName: '' })] });
  assert.deepEqual(plain(await noId.supabaseProfiles.findStoredProfile('builder-id', owner, ['builder-page'])), { kind: 'unreadable' });

  const foreign = supabaseRepository({ results: [envelope(plain(valid()), { canEdit: false })] });
  assert.deepEqual(plain(await foreign.supabaseProfiles.findStoredProfile('builder-id', owner, ['builder-page'])), { kind: 'none' }, 'someone else\'s page is not ours to protect');
  const different = supabaseRepository({ results: [envelope(plain({ ...staleCanvas(), id: 'other-id' }))] });
  assert.deepEqual(plain(await different.supabaseProfiles.findStoredProfile('builder-id', owner, ['builder-page'])), { kind: 'none' }, 'an unreadable page of another profile does not block this one');

  const legacy = supabaseRepository({ results: [envelope(null, { revision: 0 })] });
  await legacy.supabaseProfiles.findStoredProfile('builder-id', 'a'.repeat(64), ['builder-page']);
  assert.equal(legacy.calls[0].name, 'legacy_get_editor_profile');
});

function sqliteSetup() {
  const saved = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-degrade-'));
  const cache = new Map();
  const mocks = { __globals: globals };
  const { sqliteProfiles } = loadTs('src/lib/server/repositories/sqliteProfiles.ts', mocks, cache);
  const { getDatabase } = loadTs('src/lib/server/database.ts', mocks, cache);
  const put = (profile, { owner = 'owner-a', raw, published = true } = {}) => {
    const text = raw ?? JSON.stringify(profile);
    getDatabase().prepare('INSERT OR REPLACE INTO profiles (username, owner, draft, published, revision, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(profile.username, owner, text, published ? text : null, 3, new Date().toISOString());
  };
  return { sqliteProfiles, put, restore: () => { if (saved === undefined) delete process.env.FLOUGHT_DATA_DIR; else process.env.FLOUGHT_DATA_DIR = saved; } };
}

test('SQLite reads degrade a broken layout, keep valid rows unchanged, and the stored lookup finds renamed and unreadable pages', async () => {
  const t = sqliteSetup();
  try {
    t.put(staleCanvas());
    const published = await captureWarnings(() => t.sqliteProfiles.getPublishedProfile('builder-page'));
    assert.ok(published.result, 'the public page renders');
    assert.equal(published.result.pageLayout.version, 1);
    assert.ok(published.warnings.some(line => /\[profile-read\]/.test(line)));
    const editor = await captureWarnings(() => t.sqliteProfiles.getEditorProfile('builder-page', 'owner-a'));
    assert.equal(editor.result.layoutDegraded, true);
    assert.equal(editor.result.profile.pageLayout.version, 1);
    assert.equal(editor.result.revision, 3);

    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('builder-id', 'owner-a', [])), { kind: 'unreadable' }, 'found by id with no handle hint, and strict');
    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('builder-id', 'owner-b', ['builder-page'])), { kind: 'none' }, 'another owner\'s row is not ours');
    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('someone-else', 'owner-a', ['unrelated'])), { kind: 'none' });

    t.put(valid());
    const normal = await t.sqliteProfiles.getEditorProfile('builder-page', 'owner-a');
    assert.equal(Object.hasOwn(normal, 'layoutDegraded'), false);
    assert.equal(normal.profile.pageLayout.version, 2);
    const found = await t.sqliteProfiles.findStoredProfile('builder-id', 'owner-a', []);
    assert.equal(found.kind, 'readable');
    assert.equal(found.editor.profile.pageLayout.version, 2);

    t.put({ ...valid(), username: 'renamed-page' });
    const byId = await t.sqliteProfiles.findStoredProfile('builder-id', 'owner-a', ['no-longer-here']);
    assert.equal(byId.kind, 'readable', 'a page is found by id whatever handle the writer reports');

    t.put({ username: 'junk-page' }, { raw: '{not json' });
    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('some-id', 'owner-a', ['junk-page'])), { kind: 'unreadable' }, 'a row that is not even JSON at the hinted handle cannot be ruled out');
    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('some-id', 'owner-a', ['other-handle'])), { kind: 'none' });
    assert.equal(await t.sqliteProfiles.getPublishedProfile('junk-page'), null);

    t.put({ ...valid(), username: 'broken-page', id: 'broken-id', displayName: '' });
    assert.deepEqual(plain(await t.sqliteProfiles.findStoredProfile('broken-id', 'owner-a', [])), { kind: 'unreadable' });
    assert.equal(await t.sqliteProfiles.getPublishedProfile('broken-page'), null, 'broken beyond its layout is still not served');
  } finally { t.restore(); }
});

const KEYS = ['FLOUGHT_DATA_DIR', 'MIN_WRITER_VERSION', 'LAYOUT_COMMERCE_WRITES_ENABLED', 'BUILDER_LAYOUT_WRITES_ENABLED'];
function routeSetup() {
  const saved = Object.fromEntries(KEYS.map(key => [key, process.env[key]]));
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-guard-'));
  const cache = new Map();
  const mocks = { '@/lib/auth/identity': { requestOwner: async () => 'owner-a' }, '@/lib/server/config': { dataBackend: () => 'sqlite', assertWritesEnabled() {} }, __globals: globals };
  const route = loadTs('src/app/api/profiles/route.ts', mocks, cache);
  const { getDatabase } = loadTs('src/lib/server/database.ts', mocks, cache);
  const config = values => { for (const key of KEYS.slice(1)) delete process.env[key]; Object.assign(process.env, values); };
  const post = (profile, { writer = '2', revision = 0, sourceHandle } = {}) => route.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', 'X-Flought-Writer': writer },
    body: JSON.stringify({ profile, revision, publish: false, expectedRecoveryScope: 'legacy', ...(sourceHandle ? { sourceHandle } : {}) }) }));
  const get = handle => route.GET(new Request(`https://flought.test/api/profiles?handle=${handle}`));
  const restore = () => { for (const key of KEYS) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]; } };
  return { config, post, get, restore, database: getDatabase };
}
const ON = { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true', BUILDER_LAYOUT_WRITES_ENABLED: 'true' };

test('the editor opens a page with a broken layout, and an older or paused writer cannot overwrite it', async () => {
  const t = routeSetup();
  try {
    t.config(ON);
    const saved = await t.post(valid(), { revision: 0 });
    assert.equal(saved.status, 200, 'a freeform page saves');
    const revision = (await saved.json()).revision;
    t.database().prepare('UPDATE profiles SET draft = ? WHERE username = ?').run(JSON.stringify(staleCanvas()), 'builder-page');

    const opened = await captureWarnings(async () => (await t.get('builder-page')).json());
    assert.equal(opened.result.profile.pageLayout.version, 1, 'the Studio gets a page instead of a server error');
    assert.equal(opened.result.layoutDegraded, true);
    assert.equal(opened.result.revision, revision);

    const attempt = { ...opened.result.profile, bio: 'edited by an older tab' };
    for (const [config, writer] of [[{ MIN_WRITER_VERSION: '0' }, '1'], [{ MIN_WRITER_VERSION: '1', LAYOUT_COMMERCE_WRITES_ENABLED: 'true' }, '1'],
      [{ MIN_WRITER_VERSION: '1', LAYOUT_COMMERCE_WRITES_ENABLED: 'true' }, '2'], [{ ...ON, BUILDER_LAYOUT_WRITES_ENABLED: 'false' }, '2']]) {
      t.config(config);
      const response = await t.post(attempt, { writer, revision, sourceHandle: 'builder-page' });
      assert.equal(response.status, 409, JSON.stringify({ config, writer }));
      assert.match((await response.json()).error, /saved page could not be read.*Reload before saving again/);
    }
    const row = t.database().prepare('SELECT draft, revision FROM profiles WHERE username = ?').get('builder-page');
    assert.equal(Number(row.revision), revision, 'nothing was written');
    assert.equal(JSON.parse(row.draft).pageLayout.canvas.sections[0].elements[0].blockId, 'missing', 'the stored layout was not replaced');
  } finally { t.restore(); }
});

test('the stored page is found by its id even when the writer reports no source handle or an old one', async () => {
  const t = routeSetup();
  try {
    t.config(ON);
    const saved = await t.post(valid(), { revision: 0 });
    assert.equal(saved.status, 200);
    const revision = (await saved.json()).revision;
    t.config({ MIN_WRITER_VERSION: '1', LAYOUT_COMMERCE_WRITES_ENABLED: 'true' });
    const flow = { ...valid(), pageLayout: { version: 1, enabled: true, sections: valid().pageLayout.sections }, bio: 'older writer' };
    for (const sourceHandle of [undefined, 'a-handle-it-used-to-have']) {
      const response = await t.post({ ...flow, username: 'brand-new-handle' }, { writer: '2', revision, sourceHandle });
      assert.equal(response.status, 409, `no hint or a stale hint: ${sourceHandle}`);
      assert.match((await response.json()).error, /cannot be saved right now/, 'the saved freeform layout is protected');
    }
  } finally { t.restore(); }
});
