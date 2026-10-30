const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };

test('password reset request returns 429 when the sign-in limit is reached', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
    '@/lib/server/limits': {
      assertAuthRateLimit: async (key) => {
        if (key.startsWith('auth-')) throw new HttpError(429, 'Too many reset attempts. Please wait a few minutes and try again.');
      },
    },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: null }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  }, cache);
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'creator@example.com' }) }));
  assert.equal(response.status, 429);
});

test('password reset email bucket rate limits valid and malformed input equally', async () => {
  const cache = new Map();
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const emailCounts = new Map();
  const limits = {
    assertAuthRateLimit: async (key, limit) => {
      if (!key.startsWith('auth-email:')) return;
      const next = (emailCounts.get(key) || 0) + 1;
      emailCounts.set(key, next);
      if (next > limit) throw new HttpError(429, 'Too many reset attempts. Please wait a few minutes and try again.');
    },
  };
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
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
    assertAuthRateLimit: async (key, limit) => {
      if (!key.startsWith('auth-ip:')) return;
      const next = (counts.get(key) || 0) + 1;
      counts.set(key, next);
      if (next > limit) throw new HttpError(429, 'Too many reset attempts. Please wait a few minutes and try again.');
    },
  };
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
    '@/lib/server/limits': limits,
    '@/lib/auth/server': { accountClient: async () => ({ auth: { resetPasswordForEmail: async () => ({ error: null }) } }) },
    '@/lib/urlSafety': { publicSiteOrigin: () => 'https://flought.test' },
    '@/lib/auth/resetTiming': { padResetRequestDuration: async () => {} },
  }, cache);
  const previousProxy = process.env.TRUST_PROXY;
  process.env.TRUST_PROXY = 'true';
  try {
    const request = () => api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: { ...sameOrigin, 'x-forwarded-for': '203.0.113.9' }, body: JSON.stringify({ email: 'not-an-email' }) }));
    for (let index = 0; index < 60; index++) assert.equal((await request()).status, 200);
    assert.equal((await request()).status, 429);
  } finally {
    if (previousProxy === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previousProxy;
  }
});

test('password reset request returns identical success for known, unknown, invalid and upstream errors', async () => {
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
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

test('password reset reports global mail unavailability before any account lookup', async () => {
  let lookups = 0;
  let sends = 0;
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => false },
    '@/lib/auth/server': { privilegedDataClient: () => { lookups++; return {}; } },
    '@/lib/server/mail/send': { sendResend: async () => { sends++; return 'sent'; } },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'known@example.com' }) }));
  assert.equal(response.status, 503);
  assert.equal(lookups, 0);
  assert.equal(sends, 0);
});

test('secure-account recovery preserves 401 for missing or expired sessions', async () => {
  const api = loadTs('src/app/api/auth/reset/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/readiness': { authMailReady: () => true },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => null },
  });
  const response = await api.POST(new Request(`${ORIGIN}/api/auth/reset`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ secureAccount: true }) }));
  assert.equal(response.status, 401);
});

