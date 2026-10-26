const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

function loadProxy(published, { failLookup = false, host = () => ({ kind: 'app' }) } = {}) {
  const lookups = [];
  const hostCalls = [];
  const nextServer = {
    NextResponse: {
      next: () => ({ kind: 'next' }),
      rewrite: (url) => ({ kind: 'rewrite', pathname: url.pathname }),
    },
  };
  class NextResponse {
    constructor(body, init) { this.kind = 'response'; this.body = body; this.status = init.status; this.headers = init.headers; }
  }
  Object.assign(NextResponse, nextServer.NextResponse);
  nextServer.NextResponse = NextResponse;
  const { proxy, config } = loadTs('src/proxy.ts', {
    'next/server': nextServer,
    '@/lib/server/domains': {
      resolvePublicHost: async (...args) => { hostCalls.push(args); const result = host(...args); if (result instanceof Error) throw result; return result; },
    },
    '@/lib/server/profiles': {
      getPublishedProfile: async (handle) => {
        lookups.push(handle);
        if (failLookup) throw new Error('database unavailable');
        return published.has(handle) ? { username: handle } : null;
      },
    },
  });
  const run = (pathname, headers = {}) => proxy({
    nextUrl: { pathname, clone() { return { pathname: this.pathname }; } },
    headers: { get: (name) => headers[name] ?? null },
  });
  return { run, lookups, hostCalls, config };
}

test('profile proxy rewrites unknown and unpublished handles to the static 404 route', async () => {
  const { run } = loadProxy(new Set(['alexrivera']));
  assert.deepEqual(await run('/zzz-no-such-handle-123'), { kind: 'rewrite', pathname: '/zzz-no-such-handle-123/unpublished' });
  assert.deepEqual(await run('/bad%20handle'), { kind: 'rewrite', pathname: '/bad%20handle/unpublished' });
  assert.deepEqual(await run('/zzz/'), { kind: 'rewrite', pathname: '/zzz/unpublished' });
  assert.deepEqual(await run('/%E0%A4%A'), { kind: 'rewrite', pathname: '/unpublished/unpublished' });
});

test('profile proxy lets published handles, app routes and static files through, looking up only profile handles', async () => {
  const { run, lookups } = loadProxy(new Set(['alexrivera']));
  assert.deepEqual(await run('/alexrivera'), { kind: 'next' });
  assert.deepEqual(await run('/@AlexRivera'), { kind: 'next' });
  for (const route of ['/pricing', '/studio', '/privacy', '/terms', '/for', '/robots.txt', '/sitemap.xml', '/flought-mark.svg', '/_next']) {
    assert.deepEqual(await run(route), { kind: 'next' }, route);
  }
  assert.deepEqual(lookups, ['alexrivera', 'alexrivera']);
});

test('profile proxy fails open when the profile lookup errors so the page reports the failure', async () => {
  const { run } = loadProxy(new Set(), { failLookup: true });
  assert.deepEqual(await run('/alexrivera'), { kind: 'next' });
});

test('profile proxy only matches the root and single-segment paths', () => {
  const { config } = loadProxy(new Set());
  assert.deepEqual([...config.matcher], ['/', '/:handle']);
});

test('root on the app hosts passes straight through so the landing page can stay static', async () => {
  const { run, lookups, hostCalls } = loadProxy(new Set());
  assert.deepEqual(await run('/', { host: 'www.flought.com' }), { kind: 'next' });
  assert.deepEqual(hostCalls, [['www.flought.com', null, false]]);
  assert.deepEqual(lookups, [], 'no profile lookup for the landing page');
});

test('root on a connected custom domain is rewritten to the profile, keeping the visitor on /', async () => {
  const { run, hostCalls } = loadProxy(new Set(), { host: () => ({ kind: 'profile', username: 'alexrivera' }) });
  assert.deepEqual(await run('/', { host: 'internal', 'x-forwarded-host': 'links.alex.test', 'cf-ray': 'abc' }), { kind: 'rewrite', pathname: '/alexrivera' });
  assert.deepEqual(hostCalls, [['internal', 'links.alex.test', true]]);
});

test('root on an unconnected host is rewritten to the not-connected page, and a failed lookup is a 503', async () => {
  const gone = loadProxy(new Set(), { host: () => ({ kind: 'unavailable' }) });
  assert.deepEqual(await gone.run('/', { host: 'stale.example.test' }), { kind: 'rewrite', pathname: '/domain/not-connected' });
  const down = loadProxy(new Set(), { host: () => new Error('database unavailable') });
  const response = await down.run('/', { host: 'links.alex.test' });
  assert.equal(response.status, 503);
  assert.equal(response.headers['Cache-Control'], 'no-store');
});

test('the not-connected rewrite target is a static notFound page with its own noindex UI', () => {
  const page = fs.readFileSync('src/app/[username]/not-connected/page.tsx', 'utf8');
  assert.match(page, /notFound\(\)/);
  assert.doesNotMatch(page, /next\/headers|connection\(/);
  assert.match(fs.readFileSync('src/app/[username]/not-connected/not-found.tsx', 'utf8'), /index: false/);
});


test('profile page keeps its Suspense streaming and the 404 rewrite target stays a static notFound page', () => {
  const page = fs.readFileSync('src/app/[username]/page.tsx', 'utf8');
  assert.match(page, /<Suspense/);
  const target = fs.readFileSync('src/app/[username]/unpublished/page.tsx', 'utf8');
  assert.match(target, /notFound\(\)/);
  assert.doesNotMatch(target, /connection|params|cookies|headers/);
});
