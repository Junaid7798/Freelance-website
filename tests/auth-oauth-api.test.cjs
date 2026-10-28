const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const origin = 'https://flought.test';
const headers = { Origin: origin, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
test('Google OAuth remains disabled unless environment and database readiness allow it', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  let oauthCalls = 0;
  try {
    const route = loadTs('src/app/api/auth/google/route.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => origin },
      '@/lib/auth/google': { googleAuthEnabled: async () => false },
      '@/lib/auth/googleFlow': { issueGoogleFlow: async () => {}, clearGoogleFlow: async () => {} },
      '@/lib/auth/server': { accountClient: async () => ({ auth: { signInWithOAuth: async () => { oauthCalls++; return { data: { url: 'https://accounts.google.test' }, error: null }; } } }) },
    });
    const response = await route.GET(new Request(`${origin}/api/auth/google?next=%2Fstudio`, { headers }));
    assert.equal(response.status, 303);
    assert.match(response.headers.get('Location'), /authError=google-unavailable/);
    assert.equal(oauthCalls, 0);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});

test('enabled Google OAuth preserves safe return context and requests only basic scopes', async () => {
  const previous = process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
  process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = 'true';
  let options;
  try {
    const route = loadTs('src/app/api/auth/google/route.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => origin },
      '@/lib/auth/google': { googleAuthEnabled: async () => true },
      '@/lib/auth/googleFlow': { issueGoogleFlow: async () => {}, clearGoogleFlow: async () => {} },
      '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio?template=creator' ? value : '/account' },
      '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio?template=creator' ? value : '/account' },
      '@/lib/auth/server': { accountClient: async () => ({ auth: { signInWithOAuth: async input => { options = input; return { data: { url: 'https://accounts.google.test/authorize' }, error: null }; } } }) },
    });
    const response = await route.GET(new Request(`${origin}/api/auth/google?next=${encodeURIComponent('/studio?template=creator')}`, { headers }));
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('Location'), 'https://accounts.google.test/authorize');
    assert.equal(options.provider, 'google');
    assert.equal(options.options.scopes, 'openid email profile');
    assert.match(options.options.redirectTo, /%2Fstudio%3Ftemplate%3Dcreator/);
  } finally {
    if (previous === undefined) delete process.env.FLOUGHT_GOOGLE_AUTH_ENABLED;
    else process.env.FLOUGHT_GOOGLE_AUTH_ENABLED = previous;
  }
});

test('signup and resend fail closed before email lookup when mail readiness is off', async () => {
  const previousFlag = process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
  const previousKey = process.env.RESEND_API_KEY;
  delete process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
  delete process.env.RESEND_API_KEY;
  let lookups = 0;
  try {
    const results = [];
    for (const file of ['src/app/api/auth/sign-up/route.ts', 'src/app/api/auth/resend/route.ts']) {
      const route = loadTs(file, {
        '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => origin },
        '@/lib/auth/server': { privilegedDataClient: () => ({ rpc: async () => { lookups++; return { data: 'new', error: null }; } }) },
      });
      const body = file.includes('sign-up') ? { email: 'person@example.com', password: 'long-enough-password' } : { email: 'person@example.com' };
      const response = await route.POST(new Request(`${origin}/api/auth/x`, { method: 'POST', headers, body: JSON.stringify(body) }));
      results.push({ status: response.status, body: await response.text(), setCookie: response.headers.get('Set-Cookie') });
    }
    assert.deepEqual(results[0], { status: 503, body: results[1].body, setCookie: null });
    assert.equal(results[1].status, 503);
    assert.equal(results[0].setCookie, null);
    assert.equal(results[1].setCookie, null);
    assert.equal(lookups, 0);
  } finally {
    if (previousFlag === undefined) delete process.env.FLOUGHT_AUTH_SIGNUP_ENABLED;
    else process.env.FLOUGHT_AUTH_SIGNUP_ENABLED = previousFlag;
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
  }
});

test('legacy secure-account recovery sends only to the active account email', async () => {
  const deliveries = [];
  const route = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/server': {
      accountClient: async () => ({}),
      verifiedAccount: async () => ({ id: 'legacy-user', email: 'legacy@example.com', confirmed: false, accessAllowed: true, needsReverification: true }),
      privilegedDataClient: () => ({ auth: { admin: { generateLink: async input => {
        deliveries.push({ email: input.email, type: input.type });
        return { data: { user: { id: 'legacy-user' }, properties: { hashed_token: 'opaque-reset-token' } }, error: null };
      } } } }),
    },
    '@/lib/server/mail/send': { sendResend: async message => { deliveries.push({ to: message.to }); return 'sent'; } },
    '@/lib/urlSafety': { publicSiteOrigin: () => origin },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  });
  const response = await route.POST(new Request(`${origin}/api/auth/reset`, { method: 'POST', headers, body: JSON.stringify({ secureAccount: true, email: 'attacker@example.com' }) }));
  assert.equal(response.status, 200);
  assert.deepEqual(deliveries.map(value => value.email ?? value.to), ['legacy@example.com', 'legacy@example.com']);
});

test('Google flow cookie signs and binds the safe return selection', async () => {
  const values = new Map();
  const store = {
    set: (name, value, options) => { values.set(name, { value, options }); },
    get: name => values.has(name) ? { value: values.get(name).value } : undefined,
    delete: name => values.delete(name),
  };
  const flow = loadTs('src/lib/auth/googleFlow.ts', {
    'next/headers': { cookies: async () => store },
    './redirects': { safeAuthReturn: value => value === '/studio?template=creator' ? value : '/account' },
    '../server/config': { supabaseSecret: () => 'test-server-secret' },
    '../server/http': { requestIsSecure: () => true },
  });
  await flow.issueGoogleFlow('/studio?template=creator', new Request(`${origin}/api/auth/google`));
  const stored = values.get(flow.GOOGLE_FLOW_COOKIE);
  assert.equal(stored.options.httpOnly, true);
  assert.equal(stored.options.secure, true);
  const decoded = await flow.consumeGoogleFlow();
  assert.equal(decoded.next, '/studio?template=creator');
  await flow.issueGoogleFlow('/studio?template=creator', new Request(`${origin}/api/auth/google`));
  values.set(flow.GOOGLE_FLOW_COOKIE, { ...stored, value: `${stored.value}x` });
  assert.equal(await flow.consumeGoogleFlow(), null);
});

