const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

function loadProxy(published, { failLookup = false } = {}) {
  const lookups = [];
  const nextServer = {
    NextResponse: {
      next: () => ({ kind: 'next' }),
      rewrite: (url) => ({ kind: 'rewrite', pathname: url.pathname }),
    },
  };
  const { proxy, config } = loadTs('src/proxy.ts', {
    'next/server': nextServer,
    '@/lib/server/profiles': {
      getPublishedProfile: async (handle) => {
        lookups.push(handle);
        if (failLookup) throw new Error('database unavailable');
        return published.has(handle) ? { username: handle } : null;
      },
    },
  });
  const run = (pathname) => proxy({ nextUrl: { pathname, clone() { return { pathname: this.pathname }; } } });
  return { run, lookups, config };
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

test('profile proxy only matches single-segment paths', () => {
  const { config } = loadProxy(new Set());
  assert.equal(config.matcher, '/:handle');
});

test('profile page keeps its Suspense streaming and the 404 rewrite target stays a static notFound page', () => {
  const page = fs.readFileSync('src/app/[username]/page.tsx', 'utf8');
  assert.match(page, /<Suspense/);
  const target = fs.readFileSync('src/app/[username]/unpublished/page.tsx', 'utf8');
  assert.match(target, /notFound\(\)/);
  assert.doesNotMatch(target, /connection|params|cookies|headers/);
});
