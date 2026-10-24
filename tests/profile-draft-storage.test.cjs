const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const profile = () => ({ ...createBlankProfile('new-creator'), displayName: 'New creator' });
const draftKey = 'flought_profiles';
const activeKey = 'flought_active_username';

function storageHarness(initial = {}, override = {}) {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    ...override,
  };
  const api = loadTs('src/lib/profileDraftStorage.ts', { __globals: { window: {}, localStorage: storage } });
  return { values, api };
}

test('draft writes retain unrelated raw legacy records and never seed demo profiles', () => {
  const old = { username: 'old-user', themeConfig: { bgColor: '#010203', futureSetting: 'kept' }, unknown: ['legacy data'] };
  const raw = { 'old-user': old, broken: { incomplete: true } };
  const { api, values } = storageHarness({ [draftKey]: JSON.stringify(raw) });
  assert.equal(api.saveProfile(profile()).success, true);
  const saved = JSON.parse(values.get(draftKey));
  assert.deepEqual(saved['old-user'], old);
  assert.deepEqual(saved.broken, raw.broken);
  assert.deepEqual(Object.keys(saved).sort(), ['broken', 'new-creator', 'old-user']);
  assert.equal(values.get(activeKey), 'new-creator');
  const empty = storageHarness();
  assert.equal(empty.api.saveProfile(profile()).success, true);
  assert.deepEqual(Object.keys(JSON.parse(empty.values.get(draftKey))), ['new-creator']);
});

test('malformed outer draft data is refused without replacing existing browser data', () => {
  for (const raw of ['{bad json', '[]', 'null', '"legacy"', '']) {
    const { api, values } = storageHarness({ [draftKey]: raw, [activeKey]: 'previous-user' });
    const result = api.saveProfile(profile());
    assert.equal(result.success, false);
    assert.match(result.error, /Existing browser data has been kept/);
    assert.equal(values.get(draftKey), raw);
    assert.equal(values.get(activeKey), 'previous-user');
  }
});

test('validation and quota errors stay explicit and preserve previous drafts', () => {
  const raw = '{"previous-user":{"legacy":true}}';
  const { api, values } = storageHarness({ [draftKey]: raw }, { setItem: () => { throw new Error('Quota exceeded'); } });
  const invalid = api.saveProfile({ ...profile(), username: 'bad handle' });
  assert.equal(invalid.success, false);
  assert.equal(api.saveProfile(profile()).error, 'Quota exceeded');
  assert.equal(values.get(draftKey), raw);
  assert.equal(values.has(activeKey), false);
});

test('active handles normalize valid input and reject reserved or unavailable storage', () => {
  const { api, values } = storageHarness();
  assert.equal(api.getActiveUsername(), '');
  assert.equal(api.setActiveUsername(' @My-Page ').success, true);
  assert.equal(values.get(activeKey), 'my-page');
  assert.equal(api.getActiveUsername(), 'my-page');
  assert.equal(api.setActiveUsername('studio').success, false);
  assert.equal(values.get(activeKey), 'my-page');
  values.set(activeKey, '__proto__');
  assert.equal(api.getActiveUsername(), '');
  const denied = storageHarness({}, { setItem: () => { throw new Error('Storage denied'); }, getItem: () => { throw new Error('Storage denied'); } });
  assert.equal(denied.api.setActiveUsername('my-page').error, 'Storage denied');
  assert.equal(denied.api.getActiveUsername(), '');
  const server = loadTs('src/lib/profileDraftStorage.ts');
  assert.equal(server.saveProfile(profile()).success, false);
  assert.equal(server.setActiveUsername('my-page').success, false);
});

test('active-handle write failure does not claim success after preserving the saved draft', () => {
  const values = new Map();
  const { api } = storageHarness({}, { getItem: key => values.get(key) ?? null, setItem: (key, value) => {
    if (key === activeKey) throw new Error('Active profile storage denied');
    values.set(key, value);
  } });
  const result = api.saveProfile(profile());
  assert.equal(result.success, false);
  assert.match(result.error, /Active profile storage denied/);
  assert.equal(JSON.parse(values.get(draftKey))['new-creator'].displayName, 'New creator');
});

test('removeProfile drops only the renamed profile old local record', () => {
  const { api, values } = storageHarness();
  const first = profile();
  api.saveProfile({ ...first, username: 'old-handle' });
  api.saveProfile({ ...profile(), id: 'someone-else', username: 'other-page' });
  api.saveProfile({ ...first, username: 'new-handle' });
  assert.equal(JSON.parse(values.get(draftKey))['old-handle'].username, 'old-handle');
  assert.equal(api.removeProfile('@Old-Handle', 'legacy', first.id).success, true);
  assert.deepEqual(Object.keys(JSON.parse(values.get(draftKey))).sort(), ['new-handle', 'other-page']);
  assert.equal(values.get(activeKey), 'new-handle');
  assert.equal(api.removeProfile('other-page', 'legacy', first.id).success, true);
  assert.ok(JSON.parse(values.get(draftKey))['other-page'], 'a different profile with that handle is kept');
  const { getLocalProfile } = loadTs('src/lib/localProfile.ts', { __globals: { window: {}, localStorage: { getItem: key => values.get(key) ?? null } } });
  assert.equal(getLocalProfile('old-handle'), null);
  assert.equal(getLocalProfile('new-handle').username, 'new-handle');
});

test('removeProfile leaves unreadable browser data untouched', () => {
  const { api, values } = storageHarness({ [draftKey]: '{bad json' });
  const result = api.removeProfile('old-handle');
  assert.equal(result.success, false);
  assert.equal(values.get(draftKey), '{bad json');
  assert.equal(api.removeProfile('').success, false);
});
