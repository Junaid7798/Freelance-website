const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('auth return paths only retain approved internal surfaces and valid handles', () => {
  const { safeAuthReturn } = loadTs('src/lib/auth/redirects.ts');
  assert.equal(safeAuthReturn('/studio?handle=my-page&token=private#fragment'), '/studio?handle=my-page');
  assert.equal(safeAuthReturn('/studio?new=1&token=private'), '/studio?new=1');
  assert.equal(safeAuthReturn('/analytics?handle=alexrivera'), '/analytics?handle=alexrivera');
  for (const value of ['//evil.example', 'https://evil.example', '/\\evil.example', '/api/leads', '/account\n', '/studio/../api', null]) assert.equal(safeAuthReturn(value), '/account');
});

test('public auth configuration is optional, requires a pair, and refuses unsafe origins', () => {
  const previous = [process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY];
  const { getPublicAuthConfig } = loadTs('src/lib/auth/config.ts');
  try {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    assert.equal(getPublicAuthConfig(), null);
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
    assert.throws(() => getPublicAuthConfig(), /both/);
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'public-test-key';
    assert.equal(getPublicAuthConfig().url, 'https://project.supabase.co');
    for (const value of ['http://public.example', 'https://user:pass@project.supabase.co', 'https://project.supabase.co?secret=value']) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = value;
      assert.throws(() => getPublicAuthConfig());
    }
  } finally {
    ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].forEach((key, index) => { if (previous[index] === undefined) delete process.env[key]; else process.env[key] = previous[index]; });
  }
});

test('production backend configuration cannot silently fall back or expose server secrets', () => {
  const { dataBackend, supabaseSecret, assertWritesEnabled } = loadTs('src/lib/server/config.ts');
  const previous = [process.env.FLOUGHT_DATA_BACKEND, process.env.SUPABASE_SECRET_KEY, process.env.FLOUGHT_WRITE_MAINTENANCE];
  try {
    delete process.env.FLOUGHT_DATA_BACKEND; delete process.env.SUPABASE_SECRET_KEY;
    assert.equal(dataBackend(), 'sqlite');
    process.env.FLOUGHT_DATA_BACKEND = 'unknown'; assert.throws(() => dataBackend(), /sqlite or supabase/);
    assert.throws(() => supabaseSecret(), /server-only/);
    process.env.FLOUGHT_WRITE_MAINTENANCE = 'true'; assert.throws(() => assertWritesEnabled(), /temporarily paused/);
  } finally {
    ['FLOUGHT_DATA_BACKEND', 'SUPABASE_SECRET_KEY', 'FLOUGHT_WRITE_MAINTENANCE'].forEach((key, index) => { if (previous[index] === undefined) delete process.env[key]; else process.env[key] = previous[index]; });
  }
});
