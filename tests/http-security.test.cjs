const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('clientAddress ignores forwarded headers unless the proxy is trusted', () => {
  const { clientAddress } = loadTs('src/lib/server/http.ts');
  const previous = [process.env.TRUST_PROXY];
  try {
    delete process.env.TRUST_PROXY;
    const spoofed = new Request('http://localhost/api/leads', { headers: { 'x-forwarded-for': '203.0.113.9', 'cf-connecting-ip': '203.0.113.10' } });
    assert.equal(clientAddress(spoofed), 'local');
    process.env.TRUST_PROXY = 'true';
    assert.equal(clientAddress(spoofed), '203.0.113.10');
    delete process.env.TRUST_PROXY;
    const cloudflare = new Request('http://localhost/api/leads', { headers: { 'cf-ray': 'abc', 'x-forwarded-for': '198.51.100.4' } });
    assert.equal(clientAddress(cloudflare), 'local');
    process.env.TRUST_PROXY = 'true';
    assert.equal(clientAddress(cloudflare), '198.51.100.4');
    const invalid = new Request('http://localhost/api/leads', { headers: { 'x-forwarded-for': 'attacker-controlled-name' } });
    assert.equal(clientAddress(invalid), 'local');
  } finally {
    if (previous[0] === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous[0];
  }
});

test('same-origin checks require a matching Origin or Sec-Fetch-Site', () => {
  const { assertSameOrigin } = loadTs('src/lib/server/http.ts');
  const url = 'https://flought.test/api/profiles';
  assert.doesNotThrow(() => assertSameOrigin(new Request(url, { method: 'POST', headers: { Origin: 'https://flought.test' } })));
  assert.doesNotThrow(() => assertSameOrigin(new Request(url, { method: 'POST', headers: { 'Sec-Fetch-Site': 'same-origin' } })));
  assert.throws(() => assertSameOrigin(new Request(url, { method: 'POST' })), /editor/);
  assert.throws(() => assertSameOrigin(new Request(url, { method: 'POST', headers: { Origin: 'https://evil.test' } })), /editor/);
  assert.throws(() => assertSameOrigin(new Request(url, { method: 'POST', headers: { 'Sec-Fetch-Site': 'cross-site' } })), /editor/);
});

test('track beacons accept same-origin fetch metadata or referer without Origin', () => {
  const { assertTrackOrigin } = loadTs('src/lib/server/http.ts');
  const url = 'https://flought.test/api/track';
  assert.doesNotThrow(() => assertTrackOrigin(new Request(url, { method: 'POST', headers: { 'Sec-Fetch-Site': 'same-origin' } })));
  assert.doesNotThrow(() => assertTrackOrigin(new Request(url, { method: 'POST', headers: { Referer: 'https://flought.test/alice' } })));
  assert.throws(() => assertTrackOrigin(new Request(url, { method: 'POST', headers: { 'Sec-Fetch-Site': 'cross-site' } })), /editor/);
  assert.throws(() => assertTrackOrigin(new Request(url, { method: 'POST' })), /editor/);
});

test('track route accepts beacon-like POSTs and rejects explicit cross-site delivery', async () => {
  const next = { NextResponse: Response, NextRequest: Request };
  const { POST } = loadTs('src/app/api/track/route.ts', { 'next/server': next });
  const body = JSON.stringify({ kind: 'page_view', handle: 'alexrivera', deliveryKey: 'beacon-key-1234567890' });
  const beacon = new Request('https://flought.test/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json', Referer: 'https://flought.test/alexrivera' },
    body,
  });
  assert.notEqual((await POST(beacon)).status, 403);
  const fetchLike = new Request('https://flought.test/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body,
  });
  assert.notEqual((await POST(fetchLike)).status, 403);
  const cross = new Request('https://flought.test/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'Sec-Fetch-Site': 'cross-site' },
    body,
  });
  assert.equal((await POST(cross)).status, 403);
});

test('next.config security headers include CSP, frame, and pixel or embed hosts', () => {
  const { contentSecurityPolicy, appSecurityHeaders } = loadTs('next.config.ts');
  const csp = contentSecurityPolicy({ nodeEnv: 'production', supabaseUrl: 'https://example.supabase.co' });
  for (const directive of [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://*.googletagmanager.com https://connect.facebook.net https://analytics.tiktok.com",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://connect.facebook.net https://www.facebook.com https://analytics.tiktok.com https://*.tiktok.com https://example.supabase.co",
    "img-src 'self' data: blob: https: https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://connect.facebook.net https://www.facebook.com",
    "frame-src 'self' https://www.youtube-nocookie.com https://open.spotify.com https://embed.music.apple.com https://w.soundcloud.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ]) assert.match(csp, new RegExp(directive.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(csp, /unsafe-eval/);
  const devCsp = contentSecurityPolicy({ nodeEnv: 'development' });
  assert.match(devCsp, /unsafe-eval/);
  const headers = appSecurityHeaders();
  assert.ok(headers.some((entry) => entry.key === 'Content-Security-Policy'));
  assert.ok(headers.some((entry) => entry.key === 'X-Frame-Options' && entry.value === 'DENY'));
  assert.ok(headers.some((entry) => entry.key === 'Referrer-Policy'));
});

test('auth routes rate-limit repeated IP and email attempts', async () => {
  const cache = new Map();
  const limits = loadTs('src/lib/server/limits.ts', {}, cache);
  limits.setRateLimitStore({ consume: () => false });
  const signIn = loadTs('src/app/api/auth/sign-in/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { signInWithPassword: async () => ({ error: null }) } }) },
  }, cache);
  const request = new Request('https://flought.test/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://flought.test' },
    body: JSON.stringify({ email: 'creator@example.com', password: 'valid-pass' }),
  });
  const response = await signIn.POST(request);
  assert.equal(response.status, 429);
  assert.match((await response.json()).error, /sign-in attempts/);
  limits.useInMemoryRateLimitStore();
});

test('on Vercel a client-supplied cf-connecting-ip cannot choose the rate-limit address', () => {
  const { clientAddress } = loadTs('src/lib/server/http.ts');
  const previous = [process.env.TRUST_PROXY, process.env.VERCEL];
  try {
    process.env.TRUST_PROXY = 'true';
    process.env.VERCEL = '1';
    const spoofed = new Request('https://flought.com/api/auth/sign-in', { headers: { 'x-forwarded-for': '203.0.113.9', 'cf-connecting-ip': '198.51.100.77' } });
    assert.equal(clientAddress(spoofed), '203.0.113.9');
    const noForwarded = new Request('https://flought.com/api/auth/sign-in', { headers: { 'cf-connecting-ip': '198.51.100.77' } });
    assert.equal(clientAddress(noForwarded), 'local');
  } finally {
    for (const [index, name] of ['TRUST_PROXY', 'VERCEL'].entries()) {
      if (previous[index] === undefined) delete process.env[name];
      else process.env[name] = previous[index];
    }
  }
});
