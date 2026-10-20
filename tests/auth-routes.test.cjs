const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
function authRoute(modulePath, mocks = {}) {
  return loadTs(modulePath, {
    '@/lib/server/config': { dataBackend: () => 'supabase', ...(mocks.config || {}) },
    '@/lib/auth/server': mocks.authServer || { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: null }), signOut: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }), updateUser: async () => ({ error: null }) } }) },
    '@/lib/auth/recoveryProof': mocks.recoveryProof || { hasRecoveryProof: async () => true, clearRecoveryProof: async () => {} },
    ...mocks.extra,
  });
}

test('auth routes reject cross-site POSTs', async () => {
  const body = JSON.stringify({ email: 'creator@example.com', password: 'long-enough-password' });
  for (const route of ['sign-in/route.ts', 'sign-up/route.ts', 'reset/route.ts', 'reset/confirm/route.ts', 'sign-out/route.ts']) {
    const api = authRoute(`src/app/api/auth/${route}`);
    const response = await api.POST(new Request(`${ORIGIN}/api/auth/x`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' }, body }));
    assert.equal(response.status, 403, route);
  }
});

test('sign-in validates credentials and maps auth failures', async () => {
  const api = authRoute('src/app/api/auth/sign-in/route.ts', {
    authServer: { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: { code: 'invalid_credentials', message: 'Invalid login credentials' } }) } }) },
  });
  const bad = await api.POST(new Request(`${ORIGIN}/api/auth/sign-in`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'bad', password: 'short' }) }));
  assert.equal(bad.status, 400);
  const mismatch = await api.POST(new Request(`${ORIGIN}/api/auth/sign-in`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'creator@example.com', password: 'long-enough-password' }) }));
  assert.equal(mismatch.status, 401);
});

test('sign-in rate limits repeated attempts', async () => {
  loadTs('src/lib/server/limits.ts').useInMemoryRateLimitStore();
  const api = authRoute('src/app/api/auth/sign-in/route.ts');
  const request = () => api.POST(new Request(`${ORIGIN}/api/auth/sign-in`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'creator@example.com', password: 'long-enough-password' }) }));
  for (let index = 0; index < 8; index++) assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 429);
});

test('sign-up creates and signs in on supabase backend', async () => {
  const calls = [];
  const route = loadTs('src/app/api/auth/sign-up/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: { signInWithPassword: async (credentials) => { calls.push(['sign-in', credentials]); return { error: null }; } } }),
      privilegedDataClient: () => ({ auth: { admin: { createUser: async (payload) => { calls.push(['create', payload]); return { error: null }; } } } }),
    },
  });
  const response = await route.POST(new Request(`${ORIGIN}/api/auth/sign-up`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'Creator@Example.com', password: 'long-enough-password' }) }));
  assert.equal(response.status, 200);
  assert.equal(calls[0][0], 'create');
  assert.equal(calls[0][1].email_confirm, true);
  assert.equal(calls[1][0], 'sign-in');
});

test('auth routes stay disabled on sqlite backend', async () => {
  const config = { dataBackend: () => 'sqlite' };
  for (const route of ['sign-in/route.ts', 'sign-up/route.ts', 'reset/route.ts', 'reset/confirm/route.ts']) {
    const api = loadTs(`src/app/api/auth/${route}`, { '@/lib/server/config': config });
    const body = route.includes('reset/confirm') ? { password: 'long-enough-password', confirm: 'long-enough-password' } : route.includes('reset') ? { email: 'creator@example.com' } : { email: 'creator@example.com', password: 'long-enough-password' };
    const response = await api.POST(new Request(`${ORIGIN}/api/auth/x`, { method: 'POST', headers: sameOrigin, body: JSON.stringify(body) }));
    assert.equal(response.status, 503, route);
  }
});

test('sign-out clears recovery proof and succeeds on sqlite without calling supabase', async () => {
  let signedOut = false;
  let cleared = false;
  const api = loadTs('src/app/api/auth/sign-out/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'sqlite' },
    '@/lib/auth/server': { accountClient: async () => { signedOut = true; return {}; } },
    '@/lib/auth/recoveryProof': { clearRecoveryProof: async () => { cleared = true; } },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/sign-out`, { method: 'POST', headers: sameOrigin }));
  assert.equal(response.status, 200);
  assert.equal(signedOut, false);
  assert.equal(cleared, true);
});

test('password reset status on sqlite reports disabled without ready state', async () => {
  const status = loadTs('src/app/api/auth/reset/status/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'sqlite' },
    'next/server': { connection: async () => {} },
  });
  const response = await status.GET(new Request(`${ORIGIN}/api/auth/reset/status`));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { enabled: false, ready: false });
});

test('password reset request returns503 when auth rate-limit storage errors', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': {
      assertRateLimit: async (key) => {
        if (key.startsWith('auth-')) throw new HttpError(503, 'Too many reset attempts. Please wait a few minutes and try again.');
      },
    },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: null }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  }, cache);
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'creator@example.com' }) }));
  assert.equal(response.status, 503);
});

test('password reset email bucket rate limits valid and malformed input equally', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const emailCounts = new Map();
  const limits = {
    assertRateLimit: async (key, limit) => {
      if (!key.startsWith('auth-email:')) return;
      const next = (emailCounts.get(key) || 0) + 1;
      emailCounts.set(key, next);
      if (next > limit) throw new HttpError(429, 'Too many reset attempts. Please wait a few minutes and try again.');
    },
  };
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': limits,
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: null }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  }, cache);
  const compact = () => api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'foo@bar' }) }));
  const spaced = () => api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: '  FOO@BAR  ' }) }));
  for (let index = 0; index < 4; index++) assert.equal((await compact()).status, 200);
  for (let index = 0; index < 4; index++) assert.equal((await spaced()).status, 200);
  assert.equal((await compact()).status, 429);
  assert.equal((await spaced()).status, 429);
});

test('password reset request rate limits by IP and returns429', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const counts = new Map();
  const limits = {
    assertRateLimit: async (key, limit) => {
      if (!key.startsWith('auth-ip:')) return;
      const next = (counts.get(key) || 0) + 1;
      counts.set(key, next);
      if (next > limit) throw new HttpError(429, 'Too many reset attempts. Please wait a few minutes and try again.');
    },
  };
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': limits,
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: null }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  }, cache);
  const request = () => api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'not-an-email' }) }));
  for (let index = 0; index < 20; index++) assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 429);
});

test('password reset request returns identical success for known, unknown, invalid and upstream errors', async () => {
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: { message: 'User not found' } }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  });
  const bodies = [
    { email: 'known@example.com' },
    { email: 'missing@example.com' },
    { email: 'not-an-email' },
    { email: 'broken@example.com' },
  ];
  const snapshots = [];
  for (const body of bodies) {
    const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify(body) }));
    snapshots.push({ status: response.status, body: await response.text() });
  }
  for (const snapshot of snapshots) {
    assert.equal(snapshot.status, 200);
    assert.equal(snapshot.body, snapshots[0].body);
  }
});

test('password reset confirm enforces recovery proof and revokes other sessions', async () => {
  const calls = [];
  let proof = false;
  const api = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    recoveryProof: {
      hasRecoveryProof: async () => proof,
      clearRecoveryProof: async () => { calls.push('clear'); },
    },
    authServer: {
      accountClient: async () => ({
        auth: {
          getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }),
          updateUser: async () => ({ error: null }),
          signOut: async (options) => { calls.push(['signOut', options]); return { error: null }; },
        },
      }),
    },
  });
  assert.equal((await api.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }))).status, 401);
  proof = true;
  const ok = await api.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }));
  assert.equal(ok.status, 200);
  assert.equal(calls.length, 2);
  assert.equal(calls[0][0], 'signOut');
  assert.equal(calls[0][1].scope, 'others');
  assert.equal(calls[1], 'clear');
});

test('password reset confirm rejects session without proof and mismatched proof user', async () => {
  const noSession = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    authServer: { accountClient: async () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }), updateUser: async () => ({ error: null }), signOut: async () => ({ error: null }) } }) },
    recoveryProof: { hasRecoveryProof: async () => true, clearRecoveryProof: async () => {} },
  });
  const missing = await noSession.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }));
  assert.equal(missing.status, 401);
  assert.match((await missing.json()).error, /reset link expired/i);

  const wrongProof = authRoute('src/app/api/auth/reset/confirm/route.ts', {
    recoveryProof: { hasRecoveryProof: async () => false, clearRecoveryProof: async () => {} },
  });
  assert.equal((await wrongProof.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'long-enough-password', confirm: 'long-enough-password' }) }))).status, 401);
});

test('recovery proof tokens bind user, reject tampering, expiry and legacy formats', () => {
  const previous = process.env.SUPABASE_SECRET_KEY;
  process.env.SUPABASE_SECRET_KEY = 'unit-test-secret-key-value';
  try {
    const crypto = require('node:crypto');
    const { buildRecoveryProofToken, verifyRecoveryProofToken, RECOVERY_PROOF_PURPOSE } = loadTs('src/lib/auth/recoveryProof.ts');
    const token = buildRecoveryProofToken('user-abc', 1_700_000_000);
    assert.equal(verifyRecoveryProofToken(token, 'user-abc', 1_700_000_000), true);
    assert.equal(verifyRecoveryProofToken(token, 'other-user', 1_700_000_000), false);
    assert.equal(verifyRecoveryProofToken(`${token}x`, 'user-abc', 1_700_000_000), false);
    assert.equal(verifyRecoveryProofToken(token, 'user-abc', 1_700_000_000 + 16 * 60), false);
    const payload = 'user-abc.1700000900';
    const legacy = `${payload}.${crypto.createHmac('sha256', process.env.SUPABASE_SECRET_KEY).update(payload).digest('base64url')}`;
    assert.equal(verifyRecoveryProofToken(legacy, 'user-abc', 1_700_000_000), false);
    const wrongLabel = `${payload}.${crypto.createHmac('sha256', crypto.createHmac('sha256', process.env.SUPABASE_SECRET_KEY).update('wrong-label').digest()).update(`${RECOVERY_PROOF_PURPOSE}\0${payload}`).digest('base64url')}`;
    assert.equal(verifyRecoveryProofToken(wrongLabel, 'user-abc', 1_700_000_000), false);
  } finally {
    if (previous === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = previous;
  }
});

test('auth callback only redirects to approved internal paths and sets recovery proof for recovery exchanges', async () => {
  const proofCalls = [];
  const callback = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
    '@/lib/auth/server': {
      accountClient: async () => ({
        auth: {
          exchangeCodeForSession: async () => ({
            error: null,
            data: { session: { user: { id: 'user-1' } }, redirectType: 'recovery' },
          }),
        },
      }),
    },
    '@/lib/auth/recoveryProof': {
      clearRecoveryProof: async () => { proofCalls.push('clear'); },
      setRecoveryProof: async (userId) => { proofCalls.push(userId); },
    },
  });
  for (const [next, expected] of [['//evil.example', '/account'], ['/account/reset/', '/account/reset'], ['https://evil.example/account', '/account']]) {
    const response = await callback.GET(new Request(`https://flought.test/auth/callback?code=valid-code&next=${encodeURIComponent(next)}`));
    assert.equal(response.status, 303);
    assert.equal(new URL(response.headers.get('Location')).pathname, expected);
  }
  assert.deepEqual(proofCalls, ['clear', 'clear', 'user-1', 'clear']);
  const nonRecoveryCalls = [];
  const nonRecovery = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
    '@/lib/auth/server': {
      accountClient: async () => ({
        auth: {
          exchangeCodeForSession: async () => ({
            error: null,
            data: { session: { user: { id: 'user-1' } }, redirectType: 'signin' },
          }),
        },
      }),
    },
    '@/lib/auth/recoveryProof': {
      clearRecoveryProof: async () => { nonRecoveryCalls.push('clear'); },
      setRecoveryProof: async () => { nonRecoveryCalls.push('set'); },
    },
  });
  await nonRecovery.GET(new Request('https://flought.test/auth/callback?code=valid-code&next=%2Faccount%2Freset'));
  assert.deepEqual(nonRecoveryCalls, ['clear']);
  const failed = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => 'https://flought.test' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { exchangeCodeForSession: async () => ({ error: { message: 'expired' }, data: { session: null } }) } }) },
    '@/lib/auth/recoveryProof': { clearRecoveryProof: async () => {}, setRecoveryProof: async () => {} },
  });
  const resetFail = await failed.GET(new Request('https://flought.test/auth/callback?code=bad&next=%2Faccount%2Freset'));
  assert.match(resetFail.headers.get('Location'), /authError=reset-expired/);
});
