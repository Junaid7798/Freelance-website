const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('shared publication, ownership, revisions and lead delivery', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-store-'));
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = directory;
  const cache = new Map();
  const { saveEditorProfile, getPublishedProfile, getEditorProfile } = loadTs('src/lib/server/profiles.ts', {}, cache);
  const { captureSubscriber, readSubscribers } = loadTs('src/lib/server/subscribers.ts', {}, cache);
  const profile = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const custom = asFreeProfile({ ...profile, username: 'regression-creator' });
  const saved = await saveEditorProfile(custom, 'owner-a', true, 0);
  assert.equal(saved.revision, 1);
  assert.equal(saved.isPublishedVersion, true);
  assert.equal((await getEditorProfile(custom.username, 'owner-a')).isPublishedVersion, true);
  assert.equal((await getPublishedProfile('regression-creator')).displayName, custom.displayName);
  await assert.rejects(() => saveEditorProfile(custom, 'owner-b', true, 1), /belongs/);
  await assert.rejects(() => saveEditorProfile(custom, 'owner-a', true, 0), /changed/);
  await captureSubscriber('regression-creator', 'Visitor@Example.com');
  await captureSubscriber('regression-creator', 'visitor@example.com');
  assert.equal((await readSubscribers('regression-creator', 'owner-a')).length, 1);
  await assert.rejects(() => readSubscribers('regression-creator', 'owner-b'), /owner/);
  assert.equal(await getPublishedProfile('__proto__'), null);
  assert.equal(await getPublishedProfile('constructor'), null);
  const draft = await saveEditorProfile({ ...custom, displayName: 'Unpublished change' }, 'owner-a', false, 1);
  assert.equal(draft.published, true);
  assert.equal(draft.isPublishedVersion, false);
  assert.equal((await getEditorProfile(custom.username, 'owner-a')).isPublishedVersion, false);
  assert.equal((await getEditorProfile(custom.username, 'owner-b')).isPublishedVersion, true);
  assert.equal((await getPublishedProfile(custom.username)).displayName, custom.displayName);
  const renamed = await saveEditorProfile({ ...draft.profile, username: 'renamed-creator' }, 'owner-a', false, draft.revision);
  assert.equal(renamed.revision, 3);
  assert.equal(await getPublishedProfile('regression-creator'), null);
  assert.equal((await getPublishedProfile('renamed-creator')).displayName, custom.displayName);
  assert.equal((await readSubscribers('renamed-creator', 'owner-a')).length, 1);
  await assert.rejects(() => saveEditorProfile(custom, 'owner-a', true, 1), /changed/);
  const republished = await saveEditorProfile(renamed.profile, 'owner-a', true, renamed.revision);
  assert.equal(republished.isPublishedVersion, true);
  assert.equal((await getEditorProfile('renamed-creator', 'owner-a')).isPublishedVersion, true);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});

test('every shipped profile validates without modifying its schedules', () => {
  const { validateProfile } = loadTs('src/lib/validation/profile.ts');
  const profiles = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES;
  for (const fixture of Object.values(profiles)) assert.equal(validateProfile(fixture).username, fixture.username);
});

test('shared profile validation rejects reserved names and invalid schedules', () => {
  const { normalizeHandle } = loadTs('src/lib/handles.ts');
  for (const handle of ['studio', 'analytics', '.', '..', '__proto__', 'bad handle']) assert.equal(normalizeHandle(handle), null);
  assert.equal(normalizeHandle(' @My.Name '), 'my.name');
  const { validateProfile } = loadTs('src/lib/validation/profile.ts');
  assert.throws(() => validateProfile({ username: 'okay' }), /display name/);
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const blocks = [{ ...fixture.blocks[0], scheduleStart: '2026-10-20T10:00', scheduleEnd: undefined }];
  assert.throws(() => validateProfile({ ...fixture, blocks }), /timezone/);
});
