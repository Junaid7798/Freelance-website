const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('sqlite retains builder draft and publication while rejected data leaves both unchanged', async () => {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-builder-'));
  try {
    const cache = new Map();
    const { saveEditorProfile, getPublishedProfile, getEditorProfile } = loadTs('src/lib/server/profiles.ts', {}, cache);
    const source = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
    const layout = { version: 2, enabled: true, sections: [{ id: 'first' }], canvas: { version: 1, sections: [] } };
    const profile = asFreeProfile({ ...source, username: 'builder-roundtrip', blocks: [], pageLayout: layout });
    const draft = await saveEditorProfile(profile, 'owner-a', false, 0);
    assert.equal(await getPublishedProfile(profile.username), null);
    assert.equal((await getEditorProfile(profile.username, 'owner-a')).profile.pageLayout.version, 2);
    const published = await saveEditorProfile(draft.profile, 'owner-a', true, draft.revision);
    const publicLayout = (await getPublishedProfile(profile.username)).pageLayout;
    assert.equal(publicLayout.version, 2);
    const invalid = { ...published.profile, pageLayout: { ...published.profile.pageLayout, canvas: { version: 1, sections: [{ sectionId: 'missing', elements: [] }] } } };
    await assert.rejects(() => saveEditorProfile(invalid, 'owner-a', true, published.revision), /missing or moved/);
    const after = await getEditorProfile(profile.username, 'owner-a');
    assert.equal(after.revision, published.revision);
    assert.deepEqual(JSON.parse(JSON.stringify(after.profile.pageLayout)), JSON.parse(JSON.stringify(publicLayout)));
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previous;
  }
});
