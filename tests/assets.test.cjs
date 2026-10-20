const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('image uploads validate formats and serve immutable raster data', async () => {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-assets-'));
  const cache = new Map();
  const profiles = loadTs('src/app/api/profiles/route.ts', {}, cache);
  const upload = loadTs('src/app/api/assets/route.ts', {}, cache);
  const download = loadTs('src/app/api/assets/[id]/route.ts', {}, cache);
  const asset = loadTs('src/lib/server/assets.ts', {}, cache);
  const init = await profiles.GET(new Request('http://localhost/api/profiles'));
  const cookie = init.headers.get('set-cookie').split(';')[0];
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1cAAAAASUVORK5CYII=', 'base64');
  const form = new FormData();
  form.set('image', new File([bytes], 'avatar.png', { type: 'image/png' }));
  const response = await upload.POST(new Request('http://localhost/api/assets', { method: 'POST', body: form, headers: { Origin: 'http://localhost', Cookie: cookie } }));
  assert.equal(response.status, 201);
  const { url } = await response.json();
  const id = url.split('/').pop();
  const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'asset-publish', avatarUrl: url, blocks: [] });
  const published = await profiles.POST(new Request('http://localhost/api/profiles', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Cookie: cookie },
    body: JSON.stringify({ profile: fixture, publish: true, revision: 0 }),
  }));
  assert.equal(published.status, 200);
  const image = await download.GET(new Request('http://localhost' + url), { params: Promise.resolve({ id }) });
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.equal(image.headers.get('x-content-type-options'), 'nosniff');
  assert.match(image.headers.get('cache-control'), /public, max-age=31536000, immutable/);
  assert.equal(Buffer.from(await image.arrayBuffer()).equals(bytes), true);
  assert.equal(asset.imageMime(Buffer.from('<svg><script/></svg>')), null);
  await assert.rejects(() => asset.storeImage(new Uint8Array(asset.MAX_IMAGE_BYTES + 1), 'owner'), /smaller than/);
  await assert.rejects(() => asset.readImage('../secret'), /not found/);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});

test('backfills published asset references for legacy sqlite databases', async () => {
  const previous = process.env.FLOUGHT_DATA_DIR;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-legacy-assets-'));
  process.env.FLOUGHT_DATA_DIR = directory;
  const { DatabaseSync } = require('node:sqlite');
  const assetId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
  const db = new DatabaseSync(path.join(directory, 'flought.sqlite'));
  db.exec(`
    CREATE TABLE profiles (username TEXT PRIMARY KEY, owner TEXT NOT NULL, draft TEXT NOT NULL, published TEXT, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
    CREATE TABLE assets (id TEXT PRIMARY KEY, owner TEXT NOT NULL, mime TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE published_profile_assets (username TEXT NOT NULL, asset_id TEXT NOT NULL, PRIMARY KEY (username, asset_id));
  `);
  const published = JSON.stringify({ avatarUrl: '/api/assets/' + assetId, blocks: [] });
  db.prepare('INSERT INTO assets (id, owner, mime, created_at) VALUES (?, ?, ?, ?)').run(assetId, 'owner-legacy', 'image/png', new Date().toISOString());
  db.prepare('INSERT INTO profiles (username, owner, draft, published, revision, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run('legacy-published', 'owner-legacy', published, published, 1, new Date().toISOString());
  db.close();
  fs.mkdirSync(path.join(directory, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(directory, 'assets', assetId), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]));
  const cache = new Map();
  loadTs('src/lib/server/database.ts', {}, cache).getDatabase();
  const download = loadTs('src/app/api/assets/[id]/route.ts', {}, cache);
  const image = await download.GET(new Request('http://localhost/api/assets/' + assetId), { params: Promise.resolve({ id: assetId }) });
  assert.equal(image.status, 200);
  assert.match(image.headers.get('cache-control'), /public, max-age=31536000, immutable/);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});

test('draft uploads stay private until publish and only the owner can read them', async () => {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-asset-privacy-'));
  const cache = new Map();
  const upload = loadTs('src/app/api/assets/route.ts', {}, cache);
  const download = loadTs('src/app/api/assets/[id]/route.ts', {}, cache);
  const profiles = loadTs('src/app/api/profiles/route.ts', {}, cache);
  const { ownerSession } = loadTs('src/lib/server/http.ts', {}, cache);
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1cAAAAASUVORK5CYII=', 'base64');
  const form = new FormData();
  form.set('image', new File([bytes], 'avatar.png', { type: 'image/png' }));
  const init = await profiles.GET(new Request('http://localhost/api/profiles'));
  const cookie = init.headers.get('set-cookie').split(';')[0];
  const owner = ownerSession(new Request('http://localhost', { headers: { Cookie: cookie } })).owner;
  const stored = await upload.POST(new Request('http://localhost/api/assets', { method: 'POST', body: form, headers: { Origin: 'http://localhost', Cookie: cookie } }));
  const { url } = await stored.json();
  const id = url.split('/').pop();
  const stranger = await download.GET(new Request('http://localhost/api/assets/' + id), { params: Promise.resolve({ id }) });
  assert.equal(stranger.status, 404);
  const ownerView = await download.GET(new Request('http://localhost/api/assets/' + id, { headers: { Cookie: cookie } }), { params: Promise.resolve({ id }) });
  assert.equal(ownerView.status, 200);
  assert.equal(ownerView.headers.get('cache-control'), 'private, no-store');
  const profile = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'asset-owner', avatarUrl: url, blocks: [] });
  const published = await profiles.POST(new Request('http://localhost/api/profiles', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Cookie: cookie },
    body: JSON.stringify({ profile, publish: true, revision: 0 }),
  }));
  assert.equal(published.status, 200);
  const publicView = await download.GET(new Request('http://localhost/api/assets/' + id), { params: Promise.resolve({ id }) });
  assert.equal(publicView.status, 200);
  assert.match(publicView.headers.get('cache-control'), /public, max-age=31536000, immutable/);
  assert.equal(owner, ownerSession(new Request('http://localhost', { headers: { Cookie: cookie } })).owner);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});
