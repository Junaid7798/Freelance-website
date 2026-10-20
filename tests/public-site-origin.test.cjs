const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('publicSiteOrigin requires NEXT_PUBLIC_SITE_URL in production', () => {
  const { publicSiteOrigin } = loadTs('src/lib/urlSafety.ts');
  assert.throws(
    () => publicSiteOrigin({ nodeEnv: 'production', siteUrl: undefined }),
    /NEXT_PUBLIC_SITE_URL/,
  );
});

test('publicSiteOrigin rejects non-local http origins in production', () => {
  const { publicSiteOrigin } = loadTs('src/lib/urlSafety.ts');
  assert.throws(
    () => publicSiteOrigin({ nodeEnv: 'production', siteUrl: 'http://flought.test' }),
    /HTTPS/,
  );
  assert.equal(publicSiteOrigin({ nodeEnv: 'production', siteUrl: 'http://localhost:3000' }), 'http://localhost:3000');
  assert.equal(publicSiteOrigin({ nodeEnv: 'production', siteUrl: 'http://127.0.0.1:3456' }), 'http://127.0.0.1:3456');
});

test('publicSiteOrigin defaults to localhost in development', () => {
  const { publicSiteOrigin } = loadTs('src/lib/urlSafety.ts');
  assert.equal(publicSiteOrigin({ nodeEnv: 'development', siteUrl: undefined }), 'http://localhost:3000');
});
