const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('cloudflare status mapping and fake provider stay offline', async () => {
  const cache = new Map();
  const { mapCloudflareStatus } = loadTs('src/lib/server/domains/mapStatus.ts', {}, cache);
  assert.equal(mapCloudflareStatus('active', 'active').hostnameStatus, 'active');
  assert.equal(mapCloudflareStatus('pending', 'pending_validation').sslStatus, 'pending');
  assert.equal(mapCloudflareStatus('mystery', 'unknown-state').hostnameStatus, 'error');
  const { FakeHostnameProvider } = loadTs('tests/fixtures/domains.ts', {}, cache);
  const fake = new FakeHostnameProvider();
  const created = await fake.create('links.example.com');
  assert.equal(created.hostnameStatus, 'pending');
  const fetched = await fake.fetch(created.id);
  assert.equal(fetched.hostname, 'links.example.com');
});

test('cloudflare config is disabled without env', () => {
  const previous = { ...process.env };
  delete process.env.CLOUDFLARE_API_TOKEN;
  delete process.env.CLOUDFLARE_ZONE_ID;
  const cache = new Map();
  const { cloudflareEnabled } = loadTs('src/lib/server/domains/config.ts', {}, cache);
  assert.equal(cloudflareEnabled(), false);
  process.env = previous;
});
