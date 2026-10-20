const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('async repository contract preserves SQLite profile, lead and image behavior', async (context) => {
  const previousDirectory = process.env.FLOUGHT_DATA_DIR;
  const previousBackend = process.env.FLOUGHT_DATA_BACKEND;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-contract-'));
  delete process.env.FLOUGHT_DATA_BACKEND;
  const cache = new Map();
  const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
  const subscribers = loadTs('src/lib/server/subscribers.ts', {}, cache);
  const assets = loadTs('src/lib/server/assets.ts', {}, cache);
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const draft = asFreeProfile({ ...fixture, username: 'contract-creator', planStatus: 'pro', isVerified: true });
  let saved;

  try {
    await context.test('all reads and saves return promises and ignore client paid privileges', async () => {
      const pending = profiles.saveEditorProfile(draft, 'owner-a', false, 0);
      assert.equal(typeof pending?.then, 'function');
      saved = await pending;
      assert.equal(saved.revision, 1);
      assert.equal(saved.profile.planStatus, 'free');
      assert.equal(saved.profile.isVerified, false);
      const published = profiles.getPublishedProfile(draft.username);
      const editor = profiles.getEditorProfile(draft.username, 'owner-b');
      assert.equal(typeof published.then, 'function');
      assert.equal(typeof editor.then, 'function');
      assert.equal(await published, null);
      assert.equal((await editor).profile, null);
      const captured = subscribers.captureSubscriber(draft.username, 'test@example.com');
      assert.equal(typeof captured.then, 'function');
      await assert.rejects(captured, /not collecting/);
    });

    await context.test('owners, identity collisions and stale revisions remain protected', async () => {
      await assert.rejects(profiles.saveEditorProfile(draft, 'owner-b', true, 1), /belongs/);
      await assert.rejects(profiles.saveEditorProfile({ ...draft, id: 'different-profile' }, 'owner-a', true, 1), /already has/);
      await assert.rejects(profiles.saveEditorProfile(draft, 'owner-a', true, 0), /changed/);
      saved = await profiles.saveEditorProfile(draft, 'owner-a', true, 1);
      assert.equal(saved.isPublishedVersion, true);
      assert.equal((await profiles.getEditorProfile(undefined, 'owner-a')).revision, 2);
      assert.equal((await profiles.getEditorProfile(undefined, 'owner-b')).profile, null);
    });

    await context.test('unpublished changes stay private across handle changes and leads move once', async () => {
      await subscribers.captureSubscriber(draft.username, ' Visitor@Example.com ');
      await subscribers.captureSubscriber(draft.username, 'visitor@example.com');
      await assert.rejects(subscribers.readSubscribers(draft.username, 'owner-b'), /owner/);
      saved = await profiles.saveEditorProfile({ ...saved.profile, displayName: 'Private next draft' }, 'owner-a', false, saved.revision);
      assert.equal((await profiles.getPublishedProfile(draft.username)).displayName, fixture.displayName);
      assert.equal((await profiles.getEditorProfile(draft.username, 'owner-a')).profile.displayName, 'Private next draft');
      assert.equal((await profiles.getEditorProfile(draft.username, 'owner-b')).profile.displayName, fixture.displayName);
      saved = await profiles.saveEditorProfile({ ...saved.profile, username: 'contract-renamed' }, 'owner-a', false, saved.revision);
      assert.equal(await profiles.getPublishedProfile(draft.username), null);
      assert.equal((await profiles.getPublishedProfile(saved.profile.username)).username, 'contract-renamed');
      assert.equal((await profiles.getPublishedProfile(saved.profile.username)).displayName, fixture.displayName);
      const leads = await subscribers.readSubscribers(saved.profile.username, 'owner-a');
      assert.equal(leads.length, 1);
      assert.equal(leads[0].email, 'visitor@example.com');
      assert.equal(leads[0].username, 'contract-renamed');
      await assert.rejects(profiles.saveEditorProfile(draft, 'owner-a', true, 1), /changed/);
    });

    await context.test('competing revisions and rejected renames leave publication and leads intact', async () => {
      const other = asFreeProfile({ ...fixture, id: 'other-profile', username: 'other-contract-creator' });
      await profiles.saveEditorProfile(other, 'owner-b', true, 0);
      await assert.rejects(profiles.saveEditorProfile({ ...saved.profile, username: other.username }, 'owner-a', true, saved.revision), { status: 403 });
      assert.equal((await profiles.getPublishedProfile(saved.profile.username)).displayName, fixture.displayName);
      const subscribersPending = subscribers.readSubscribers(saved.profile.username, 'owner-a');
      assert.equal(typeof subscribersPending.then, 'function');
      assert.equal((await subscribersPending).length, 1);
      const concurrent = await Promise.allSettled([
        profiles.saveEditorProfile(saved.profile, 'owner-a', false, saved.revision),
        profiles.saveEditorProfile(saved.profile, 'owner-a', false, saved.revision),
      ]);
      assert.equal(concurrent.filter((result) => result.status === 'fulfilled').length, 1);
      assert.equal(concurrent.find((result) => result.status === 'rejected').reason.status, 409);
    });

    await context.test('fixture fallback, invalid handles and image bytes retain their contracts', async () => {
      assert.equal((await profiles.getPublishedProfile(fixture.username)).id, fixture.id);
      await assert.rejects(subscribers.captureSubscriber(fixture.username, 'fixture@example.com'), /not collecting/);
      assert.equal(await profiles.getPublishedProfile('__proto__'), null);
      await assert.rejects(profiles.getEditorProfile('bad handle', 'owner-a'), /valid profile handle/);
      await assert.rejects(subscribers.captureSubscriber('contract-renamed', 'bad email'), /valid email/);
      const bytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
      const url = await assets.storeImage(bytes, 'owner-a');
      const image = await assets.readImage(url.split('/').pop(), 'owner-a');
      assert.equal(image.mime, 'image/png');
      assert.deepEqual(Buffer.from(image.bytes), Buffer.from(bytes));
      await assert.rejects(assets.storeImage(new Uint8Array(), 'owner-a'), /smaller than/);
      await assert.rejects(assets.storeImage(Uint8Array.from([1, 2, 3]), 'owner-a'), /JPEG/);
      await assert.rejects(assets.readImage('../private'), /not found/);
    });
  } finally {
    if (previousDirectory == null) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previousDirectory;
    if (previousBackend == null) delete process.env.FLOUGHT_DATA_BACKEND;
    else process.env.FLOUGHT_DATA_BACKEND = previousBackend;
  }
});

test('backend selection defaults to SQLite and rejects unavailable backends', async () => {
  const profiles = loadTs('src/lib/server/profiles.ts');
  const previous = process.env.FLOUGHT_DATA_BACKEND;
  try {
    process.env.FLOUGHT_DATA_BACKEND = 'supabase';
    await assert.rejects(profiles.getPublishedProfile('alex'), /Supabase is not configured/i);
    process.env.FLOUGHT_DATA_BACKEND = 'unexpected';
    await assert.rejects(profiles.getPublishedProfile('alex'), /unsupported.*FLOUGHT_DATA_BACKEND/i);
  } finally {
    if (previous == null) delete process.env.FLOUGHT_DATA_BACKEND;
    else process.env.FLOUGHT_DATA_BACKEND = previous;
  }
});

test('unknown backends reject all facades before local asset writes', async () => {
  const previousDirectory = process.env.FLOUGHT_DATA_DIR;
  const previousBackend = process.env.FLOUGHT_DATA_BACKEND;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-backend-'));
  process.env.FLOUGHT_DATA_DIR = directory;
  process.env.FLOUGHT_DATA_BACKEND = 'unexpected';
  const cache = new Map();
  const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
  const subscribers = loadTs('src/lib/server/subscribers.ts', {}, cache);
  const assets = loadTs('src/lib/server/assets.ts', {}, cache);
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  try {
    const pending = [
      profiles.getPublishedProfile('alex'), profiles.getEditorProfile('alex', 'owner'),
      profiles.saveEditorProfile(fixture, 'owner', true, 0),
      subscribers.captureSubscriber('alex', 'example@example.com'), subscribers.readSubscribers('alex', 'owner'),
      assets.storeImage(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), 'owner'), assets.readImage('missing'),
    ];
    await Promise.all(pending.map((operation) => assert.rejects(operation, /unsupported.*FLOUGHT_DATA_BACKEND/i)));
    assert.equal(fs.readdirSync(directory).length, 0);
  } finally {
    if (previousDirectory == null) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previousDirectory;
    if (previousBackend == null) delete process.env.FLOUGHT_DATA_BACKEND;
    else process.env.FLOUGHT_DATA_BACKEND = previousBackend;
  }
});
