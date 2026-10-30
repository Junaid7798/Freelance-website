const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('HTTP APIs publish across clients and protect private subscribers', async () => {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-api-'));
  const cache = new Map();
  const profiles = loadTs('src/app/api/profiles/route.ts', {}, cache);
  const leads = loadTs('src/app/api/leads/route.ts', {}, cache);
  const store = loadTs('src/lib/server/profiles.ts', {}, cache);
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const profile = asFreeProfile({ ...fixture, username: 'http-creator' });
  const request = (route, body, cookie, origin = 'http://localhost') => new Request('http://localhost/api/' + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body),
  });
  const initialized = await profiles.GET(new Request('http://localhost/api/profiles'));
  assert.equal(initialized.status, 200);
  const initialCookie = initialized.headers.get('set-cookie').split(';')[0];
  assert.equal((await initialized.json()).profile, null);
  const published = await profiles.POST(request('profiles', { profile, publish: true, revision: 0 }, initialCookie));
  assert.equal(published.status, 200);
  const cookie = published.headers.get('set-cookie').split(';')[0];
  assert.equal(cookie, initialCookie);
  assert.match(published.headers.get('set-cookie'), /HttpOnly/);
  assert.equal((await store.getPublishedProfile('http-creator')).username, 'http-creator');
  const refused = await profiles.POST(request('profiles', { profile, publish: true, revision: 1 }));
  assert.equal(refused.status, 403);
  const crossSite = await profiles.POST(request('profiles', { profile, publish: true, revision: 1 }, cookie, 'https://other.test'));
  assert.equal(crossSite.status, 403);
  const captured = await leads.POST(request('leads', { username: 'http-creator', email: 'audience@example.test' }));
  assert.equal(captured.status, 200);
  const denied = await leads.GET(new Request('http://localhost/api/leads?username=http-creator'));
  assert.equal(denied.status, 403);
  const exported = await leads.GET(new Request('http://localhost/api/leads?username=http-creator', { headers: { Cookie: cookie } }));
  assert.equal(exported.status, 200);
  assert.equal((await exported.json()).leads.length, 1);
  assert.match(exported.headers.get('cache-control'), /no-store/);
  const invalid = await profiles.POST(request('profiles', { profile: { ...profile, username: 'studio' }, revision: 1 }, cookie));
  assert.equal(invalid.status, 400);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});

test('local recovery rejects malformed data and reports unavailable storage', () => {
  const localStorage = { getItem: () => '{"broken":{}}', setItem: () => { throw new Error('Quota exceeded'); } };
  const storage = loadTs('src/lib/storage.ts', { __globals: { window: {}, localStorage } });
  assert.equal(storage.getStoredProfiles().broken, undefined);
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const result = storage.saveProfile({ ...fixture, blocks: [] });
  assert.equal(result.success, false);
  assert.match(result.error, /Quota/);
  assert.equal(storage.saveProfile({ ...fixture, username: 'bad handle' }).success, false);
});

test('profile and lead APIs wait for asynchronous repository failures', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const failLater = async () => {
    await Promise.resolve();
    throw new HttpError(409, 'Repository revision conflict.');
  };
  const profiles = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/server/profiles': { getEditorProfile: failLater, saveEditorProfile: failLater },
  }, cache);
  const leads = loadTs('src/app/api/leads/route.ts', {
    '@/lib/server/subscribers': { readSubscribers: failLater, captureSubscriber: failLater },
  }, cache);
  const profile = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const post = (route, body) => new Request('http://localhost/api/' + route, {
    method: 'POST', headers: { Origin: 'http://localhost', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const responses = await Promise.all([
    profiles.GET(new Request('http://localhost/api/profiles')),
    profiles.POST(post('profiles', { profile, publish: true, revision: 0 })),
    leads.GET(new Request('http://localhost/api/leads?username=alex')),
    leads.POST(post('leads', { username: 'alex', email: 'visitor@example.com' })),
  ]);
  for (const response of responses) {
    assert.equal(response.status, 409);
    assert.equal((await response.json()).error, 'Repository revision conflict.');
  }
});

test('CSV escapes content and first-time subscribers are never fabricated', async () => {
  const client = loadTs('src/lib/leads.ts', { __globals: { fetch: async () => Response.json({ leads: [] }) } });
  assert.equal((await client.getStoredLeads('new')).length, 0);
  const csv = client.leadsCsv([{ id: 'id', username: 'me', email: '=formula@example.test', capturedAt: 'now' }]);
  assert.match(csv, /'=formula@example.test/);
  assert.match(csv, /\r\n/);
});

test('a lead POST is limited per address and again per address and page', async () => {
  const keys = [];
  const http = loadTs('src/lib/server/http.ts');
  const { HttpError } = http;
  const limited = new Set();
  const leads = loadTs('src/app/api/leads/route.ts', {
    '@/lib/server/http': http,
    '@/lib/server/limits': { assertRateLimit: async (key, limit) => {
      keys.push([key, limit]);
      if (limited.has(key.split(':')[0])) throw new HttpError(429, 'Too many requests.');
    } },
    '@/lib/server/subscribers': { captureSubscriber: async () => undefined, readSubscribers: async () => [] },
  });
  const post = body => leads.POST(new Request('http://localhost/api/leads', {
    method: 'POST', headers: { Origin: 'http://localhost', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }));
  assert.equal((await post({ username: 'Alex ', email: 'visitor@example.com' })).status, 200);
  assert.deepEqual(keys.map(([key, limit]) => [key.split(':')[0], limit]), [['lead', 20], ['lead-page', 5]]);
  assert.match(keys[1][0], /^lead-page:[^:]+:alex$/, 'the page part of the key is trimmed and lower-cased');
  limited.add('lead-page');
  assert.equal((await post({ username: 'alex', email: 'visitor2@example.com' })).status, 429);
});

test('text fields drop bidirectional override controls but keep ordinary right-to-left text', () => {
  const { text } = loadTs('src/lib/validation/values.ts');
  assert.equal(text('evil\u202Elive\u202C ', 50), 'evillive');
  assert.equal(text('\u2066isolated\u2069', 50), 'isolated');
  assert.equal(text('مرحبا بالعالم\u200F', 50), 'مرحبا بالعالم\u200F');
  assert.equal(text(undefined, 50, 'fallback'), 'fallback');
});
