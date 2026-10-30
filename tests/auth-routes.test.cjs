const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
function authRoute(modulePath, mocks = {}) {
  return loadTs(modulePath, {
    '@/lib/server/config': { dataBackend: () => 'supabase', ...(mocks.config || {}) },
    '@/lib/auth/server': mocks.authServer || { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: null }), signOut: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }), updateUser: async () => ({ error: null }) } }) },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/recoveryProof': mocks.recoveryProof || { hasRecoveryProof: async () => true, clearRecoveryProof: async () => {} },
    ...mocks.extra,
  });
}

test('auth routes reject cross-site POSTs', async () => {
  const body = JSON.stringify({ email: 'creator@example.com', password: 'long-enough-password' });
  for (const route of ['sign-in/route.ts', 'sign-up/route.ts', 'resend/route.ts', 'confirm-email/route.ts', 'reset/route.ts', 'reset/confirm/route.ts', 'password/change/route.ts', 'sign-out/route.ts']) {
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

test('pending and unknown sign-in failures share the same 401 response', async () => {
  const results = [];
  for (const code of ['invalid_credentials', 'email_not_confirmed', 'user_not_found', 'email_exists']) {
    const api = authRoute('src/app/api/auth/sign-in/route.ts', {
      authServer: { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: { code, message: code } }) } }) },
      extra: { '@/lib/server/limits': { assertAuthRateLimit: async () => {} } },
    });
    const response = await api.POST(new Request(`${ORIGIN}/api/auth/sign-in`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'person@example.com', password: 'long-enough-password' }) }));
    results.push({ status: response.status, body: await response.text() });
  }
  assert.equal(results[0].status, 401);
  assert.deepEqual(results[1], results[0]);
  assert.deepEqual(results[2], results[0]);
  assert.deepEqual(results[3], results[0]);
});

test('sign-in rate limits repeated attempts', async () => {
  const counts = new Map();
  const http = loadTs('src/lib/server/http.ts');
  const api = authRoute('src/app/api/auth/sign-in/route.ts', {
    extra: {
      '@/lib/server/http': http,
      '@/lib/server/limits': { assertAuthRateLimit: async (key, limit) => {
        const next = (counts.get(key) || 0) + 1;
        counts.set(key, next);
        if (next > limit) throw new http.HttpError(429, 'Too many sign-in attempts.');
      } },
    },
  });
  const request = () => api.POST(new Request(`${ORIGIN}/api/auth/sign-in`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'creator@example.com', password: 'long-enough-password' }) }));
  // One address and one email: ten attempts, then the pair bucket answers 429.
  for (let index = 0; index < 10; index++) assert.equal((await request()).status, 200);
  assert.equal((await request()).status, 429);
});

test('valid sign-up responses are identical for new, unconfirmed, and confirmed email states', async () => {
  const previousFlag = process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
  const previousKey = process.env.RESEND_API_KEY;
  process.env.FLOUGHT_AUTH_SIGNUP_ENABLED = 'true';
  process.env.RESEND_API_KEY = 'test-send-key';
  const snapshots = [];
  const calls = [];
  try {
  for (const state of ['new', 'unconfirmed', 'confirmed']) {
    const route = loadTs('src/app/api/auth/sign-up/route.ts', {
      '@/lib/server/config': { dataBackend: () => 'supabase' },
      '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
      '@/lib/auth/readiness': { authSignupReady: () => true },
      '@/lib/auth/redirects': { safeAuthReturn: value => typeof value === 'string' ? value : '/account' },
      '@/lib/urlSafety': { publicSiteOrigin: () => ORIGIN },
      '@/lib/server/mail/send': { sendResend: async message => { calls.push(['mail', message]); return 'sent'; } },
      '@/lib/auth/server': {
        publicDataClient: () => ({ auth: { resend: async input => { calls.push(['resend', input]); return { error: null }; } } }),
        privilegedDataClient: () => ({
          rpc: async () => ({ data: state, error: null }),
          auth: { admin: { generateLink: async input => { calls.push(['generate', input]); return { data: { user: { id: 'user-1' }, properties: { hashed_token: 'opaque-token', action_link: 'unused', verification_type: input.type } }, error: null }; } } },
        }),
      },
    });
    const response = await route.POST(new Request(`${ORIGIN}/api/auth/sign-up`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'Creator@Example.com', password: 'long-enough-password', next: '/studio?template=creator' }) }));
    snapshots.push({ status: response.status, body: await response.text(), setCookie: response.headers.get('Set-Cookie'), cache: response.headers.get('Cache-Control') });
  }
  assert.deepEqual(snapshots[0], snapshots[1]);
  assert.deepEqual(snapshots[0], snapshots[2]);
  assert.equal(snapshots[0].status, 202);
  assert.equal(snapshots[0].setCookie, null);
  assert.equal(snapshots[0].cache, 'private, no-store');
  assert.match(snapshots[0].body, /Check your email for the next step/);
  assert.equal(calls.some(call => call[0] === 'generate'), true);
  assert.equal(calls.some(call => call[0] === 'resend'), false);
  assert.equal(calls.some(call => call[0] === 'mail'), true);
  assert.equal(calls.some(call => call[0] === 'create'), false);
  } finally {
    if (previousFlag === undefined) delete process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
    else process.env.FLOUGHT_AUTH_SIGNUP_ENABLED = previousFlag;
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
  }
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
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/sign-out`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ scope: 'local' }) }));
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

