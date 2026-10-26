const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };
const vitals = loadTs('src/lib/server/analytics/vitals.ts');
const route = loadTs('src/app/api/vitals/route.ts');

test('vitals route normalization buckets profile paths and strips queries', () => {
  assert.equal(vitals.normalizeVitalsRoute('/creator?ref=x'), '/[username]');
  assert.equal(vitals.normalizeVitalsRoute('/pricing'), '/pricing');
  assert.equal(vitals.normalizeVitalsRoute('/studio'), null);
});

test('vitals accept the audience landing routes and still reject unknown /for paths', () => {
  for (const slug of ['influencers', 'musicians', 'visual-makers']) {
    assert.equal(vitals.normalizeVitalsRoute(`/for/${slug}`), `/for/${slug}`);
    assert.equal(vitals.parseVitalsBody({ name: 'LCP', value: 100, id: 'metric-key-5', route: `/for/${slug}?ref=x` }, '/').route, `/for/${slug}`);
  }
  assert.equal(vitals.normalizeVitalsRoute('/for/xyz'), null);
  assert.equal(vitals.normalizeVitalsRoute('/for'), null);
  assert.throws(() => vitals.parseVitalsBody({ name: 'LCP', value: 100, id: 'metric-key-5', route: '/for/xyz' }, '/'), /not reportable/);
});

test('vitals body validation rejects unknown metrics and negative values', () => {
  assert.throws(() => vitals.parseVitalsBody({ name: 'FID', value: 1, id: 'abcd1234', route: '/' }, '/'), /Unsupported/);
  assert.throws(() => vitals.parseVitalsBody({ name: 'LCP', value: -1, id: 'abcd1234', route: '/' }, '/'), /range/);
  const parsed = vitals.parseVitalsBody({ name: 'LCP', value: 1200, id: 'metric-key-1', route: '/pricing' }, '/pricing');
  assert.equal(parsed.route, '/pricing');
});

test('vitals sampling honors VITALS_SAMPLE_RATE deterministically', () => {
  const before = process.env.VITALS_SAMPLE_RATE;
  process.env.VITALS_SAMPLE_RATE = '0';
  try {
    assert.equal(vitals.vitalsSampleAccepted('metric-key-1'), false);
  } finally {
    if (before === undefined) delete process.env.VITALS_SAMPLE_RATE; else process.env.VITALS_SAMPLE_RATE = before;
  }
  process.env.VITALS_SAMPLE_RATE = '1';
  try {
    assert.equal(vitals.vitalsSampleAccepted('metric-key-1'), true);
  } finally {
    if (before === undefined) delete process.env.VITALS_SAMPLE_RATE; else process.env.VITALS_SAMPLE_RATE = before;
  }
});

test('custom domain root path buckets as profile route', () => {
  const before = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    assert.equal(vitals.normalizeVitalsRoute('/', 'creator.example.com'), '/[username]');
    assert.equal(vitals.normalizeVitalsRoute('/', 'flought.test'), '/');
    const parsed = vitals.parseVitalsBody({ name: 'LCP', value: 100, id: 'metric-key-3', route: '/' }, '/', 'creator.example.com');
    assert.equal(parsed.route, '/[username]');
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = before;
  }
});

test('vitals route accepts referer-only same-origin beacons', { concurrency: 1 }, async () => {
  loadTs('src/lib/server/limits.ts').useInMemoryRateLimitStore();
  const before = process.env.VITALS_SAMPLE_RATE;
  process.env.VITALS_SAMPLE_RATE = '0';
  try {
    const body = JSON.stringify({ name: 'TTFB', value: 50, id: 'metric-key-4', route: '/pricing' });
    const accepted = await route.POST(new Request(`${ORIGIN}/api/vitals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: `${ORIGIN}/pricing` },
      body,
    }));
    assert.equal(accepted.status, 202);
    const rejected = await route.POST(new Request(`${ORIGIN}/api/vitals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://evil.test/pricing' },
      body,
    }));
    assert.equal(rejected.status, 403);
  } finally {
    if (before === undefined) delete process.env.VITALS_SAMPLE_RATE; else process.env.VITALS_SAMPLE_RATE = before;
  }
});

test('vitals route rejects cross-site posts', { concurrency: 1 }, async () => {
  loadTs('src/lib/server/limits.ts').useInMemoryRateLimitStore();
  const body = JSON.stringify({ name: 'LCP', value: 10, id: 'metric-key-1', route: '/' });
  const response = await route.POST(new Request(`${ORIGIN}/api/vitals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.test' },
    body,
  }));
  assert.equal(response.status, 403);
});

test('vitals route rate limits repeated delivery', { concurrency: 1 }, async () => {
  loadTs('src/lib/server/limits.ts').useInMemoryRateLimitStore();
  const beforeBackend = process.env.FLOUGHT_DATA_BACKEND;
  process.env.FLOUGHT_DATA_BACKEND = 'sqlite';
  const rateRoute = loadTs('src/app/api/vitals/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'sqlite' },
  });
  const beforeProxy = process.env.TRUST_PROXY;
  process.env.TRUST_PROXY = 'true';
  const before = process.env.VITALS_SAMPLE_RATE;
  process.env.VITALS_SAMPLE_RATE = '1';
  try {
    const headers = { ...sameOrigin, 'cf-ray': 'test', 'cf-connecting-ip': '203.0.113.199' };
    const body = JSON.stringify({ name: 'CLS', value: 0.01, id: 'metric-key-2', route: '/pricing' });
    const request = () => rateRoute.POST(new Request(`${ORIGIN}/api/vitals`, { method: 'POST', headers, body }));
    for (let index = 0; index < 120; index += 1) assert.equal((await request()).status, 202);
    assert.equal((await request()).status, 429);
  } finally {
    if (beforeProxy === undefined) delete process.env.TRUST_PROXY; else process.env.TRUST_PROXY = beforeProxy;
    if (before === undefined) delete process.env.VITALS_SAMPLE_RATE; else process.env.VITALS_SAMPLE_RATE = before;
    if (beforeBackend === undefined) delete process.env.FLOUGHT_DATA_BACKEND; else process.env.FLOUGHT_DATA_BACKEND = beforeBackend;
  }
});
