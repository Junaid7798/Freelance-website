const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('syncCloudflareHostname skips create when providerId is set', async () => {
  const cache = new Map();
  const { FakeHostnameProvider } = loadTs('src/lib/server/domains/cloudflareProvider.ts', {}, cache);
  const provider = new FakeHostnameProvider();
  await provider.create('links.example.com');
  let createCalls = 0;
  const original = provider.create.bind(provider);
  provider.create = async (...args) => { createCalls += 1; return original(...args); };
  const { syncCloudflareHostname } = loadTs('src/lib/server/domains/connect.ts', {}, cache);
  await assert.rejects(
    () => syncCloudflareHostname('links.example.com', 'fake-links.example.com', provider),
    /Supabase|hostname|Cloudflare|configured/i,
  );
  assert.equal(createCalls, 0);
});

test('assertConnectHostname rejects the platform site host', () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://www.flought.com';
  const { assertConnectHostname } = loadTs('src/lib/server/domains/assertHost.ts');
  assert.throws(() => assertConnectHostname('www.flought.com'), /outside the Flought app domain/);
  if (previous) process.env.NEXT_PUBLIC_SITE_URL = previous;
});
