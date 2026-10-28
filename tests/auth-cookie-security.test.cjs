const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('cookies follow actual HTTPS or explicitly trusted proxy HTTPS without downgrades', () => {
  const previous = process.env.TRUST_PROXY;
  const { privateJson } = loadTs('src/lib/server/http.ts');
  const cookie = (url, proto) => privateJson({}, new Request(url, {
    headers: proto ? { 'x-forwarded-proto': proto } : {},
  }), 'a'.repeat(64)).headers.get('set-cookie');
  try {
    delete process.env.TRUST_PROXY;
    assert.doesNotMatch(cookie('http://localhost/api/profiles'), /Secure/);
    assert.doesNotMatch(cookie('http://origin.internal/api/profiles', 'https'), /Secure/);
    assert.match(cookie('https://flought.test/api/profiles'), /Secure/);
    assert.match(cookie('https://flought.test/api/profiles', 'http'), /Secure/);
    process.env.TRUST_PROXY = 'true';
    assert.match(cookie('http://origin.internal/api/profiles', 'https'), /Secure/);
    assert.doesNotMatch(cookie('http://localhost/api/profiles', 'http'), /Secure/);
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  }
});
