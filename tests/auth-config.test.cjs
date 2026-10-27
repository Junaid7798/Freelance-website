const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('auth return paths only retain approved internal surfaces and valid handles', () => {
  const { safeAuthReturn } = loadTs('src/lib/auth/redirects.ts');
  assert.equal(safeAuthReturn('/studio?handle=my-page&token=private#fragment'), '/studio?handle=my-page');
  assert.equal(safeAuthReturn('/studio?new=1&token=private'), '/studio?new=1');
  assert.equal(safeAuthReturn('/studio?design=signal%3Av1&purpose=persona&layout=grid&new=1&token=private'), '/studio?new=1&design=signal%3Av1&purpose=persona&layout=grid');
  assert.equal(safeAuthReturn('/studio?new=1&design=future%3Av3&purpose=persona&layout=grid'), '/studio?new=1');
  assert.equal(safeAuthReturn('/analytics?handle=alexrivera'), '/analytics?handle=alexrivera');
  assert.equal(safeAuthReturn('/account/reset'), '/account/reset');
  assert.equal(safeAuthReturn('/account/reset/'), '/account/reset');
  for (const value of ['//evil.example', 'https://evil.example', '/\\evil.example', '/api/leads', '/account\n', '/studio/../api', null]) assert.equal(safeAuthReturn(value), '/account');
});

test('password sign-in accepts a normal email and password and hides whether an account exists', () => {
  const { readPasswordCredentials, passwordAuthFailure } = loadTs('src/lib/auth/password.ts');
  const credentials = readPasswordCredentials({ email: ' Creator@Example.com ', password: 'page-pass' });
  assert.equal(credentials.email, 'creator@example.com');
  assert.equal(credentials.password, 'page-pass');
  assert.throws(() => readPasswordCredentials({ email: 'creator@example.com', password: 'short' }), /8 and 72/);
  assert.throws(() => readPasswordCredentials({ email: 'not-an-email', password: 'page-pass' }), /valid email/);
  const existing = passwordAuthFailure('email_exists', 'already been registered', 'fallback');
  assert.equal(existing.status, 401);
  assert.equal(existing.message, 'That email or password does not match.');
  const mismatch = passwordAuthFailure('invalid_credentials', 'Invalid login credentials', 'fallback');
  assert.equal(mismatch.status, 401);
  assert.equal(mismatch.message, 'That email or password does not match.');
  const unexpected = passwordAuthFailure('unexpected', 'upstream', 'Please try again.');
  assert.equal(unexpected.status, 503);
  assert.equal(unexpected.message, 'Please try again.');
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

test('mail readiness is independent from the signup feature flag', () => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFlag = process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
  process.env.RESEND_API_KEY = 'test-send-key';
  delete process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
  try {
    const ready = loadTs('src/lib/auth/readiness.ts', { '../server/config': { dataBackend: () => 'supabase' } });
    assert.equal(ready.authMailReady(), true);
    assert.equal(ready.authSignupReady(), false);
    process.env.FLOUGHT_AUTH_SIGNUP_ENABLED = 'true';
    assert.equal(ready.authSignupReady(), true);
  } finally {
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
    if (previousFlag === undefined) delete process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
    else process.env.FLOUGHT_AUTH_SIGNUP_ENABLED = previousFlag;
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

test('production sqlite requires an explicit persistent volume flag', () => {
  const { assertProductionStorage } = loadTs('src/lib/server/database.ts');
  const previous = [process.env.NODE_ENV, process.env.FLOUGHT_DATA_BACKEND, process.env.FLOUGHT_PERSISTENT_VOLUME, process.env.NEXT_PHASE];
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.FLOUGHT_DATA_BACKEND;
    delete process.env.FLOUGHT_PERSISTENT_VOLUME;
    delete process.env.NEXT_PHASE;
    assert.throws(() => assertProductionStorage(), /FLOUGHT_PERSISTENT_VOLUME/);
    process.env.NEXT_PHASE = 'phase-production-build';
    assert.doesNotThrow(() => assertProductionStorage());
    delete process.env.NEXT_PHASE;
    process.env.FLOUGHT_PERSISTENT_VOLUME = 'true';
    assert.doesNotThrow(() => assertProductionStorage());
  } finally {
    ['NODE_ENV', 'FLOUGHT_DATA_BACKEND', 'FLOUGHT_PERSISTENT_VOLUME', 'NEXT_PHASE'].forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key]; else process.env[key] = previous[index];
    });
  }
});
