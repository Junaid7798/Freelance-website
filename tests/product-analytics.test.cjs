const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const product = (id, section, type = 'link') => ({ id, type, title: id, isActive: true, metadata: { section, product: { v: 1, relationship: 'own' } } });
const profile = { blocks: [product('a', 'first'), product('b', 'second', 'bento_card'), product('zero', 'unknown'),
  { id: 'ordinary', type: 'link', title: 'ordinary' }, product('unsupported', 'first', 'audio_track')],
pageLayout: { enabled: true, sections: [{ id: 'first', name: 'Collection' }, { id: 'second' }] } };
const summary = { views: 40, links: [{ blockId: 'b', clicks: 6 }, { blockId: 'a', clicks: 2 }, { blockId: 'removed', clicks: 30 }, { blockId: 'ordinary', clicks: 5 }] };

test('ranks current published link and bento products and shares their clicks only', () => {
  const { buildProductReport } = loadTs('src/lib/analytics/products.ts');
  const report = buildProductReport(profile, summary);
  assert.deepEqual(Array.from(report.products, (row) => row.blockId), ['b', 'a', 'zero']);
  assert.equal(report.products[0].share, 75);
  assert.equal(report.products[0].clicksPer100Views, 15);
  assert.equal(report.products[2].clicks, 0);
  assert.equal(report.sections[0].clicks, 2);
  assert.equal(report.sections[1].name, 'Section 2');
});

test('zero recorded views and zero product clicks have no invented ratios', () => {
  const { buildProductReport } = loadTs('src/lib/analytics/products.ts');
  const report = buildProductReport(profile, { views: 0, links: [] });
  assert.equal(report.products[0].clicksPer100Views, null);
  assert.equal(report.products[0].share, null);
});

test('a capped summary keeps missing product counts and all shares unknown', () => {
  const { buildProductReport } = loadTs('src/lib/analytics/products.ts');
  const links = [{ blockId: 'b', clicks: 6 }, ...Array.from({ length: 99 }, (_, index) => ({ blockId: 'old-' + index, clicks: 1 }))];
  const report = buildProductReport(profile, { views: 40, links });
  assert.equal(report.capped, true);
  assert.equal(report.products[0].clicks, 6);
  assert.equal(report.products[1].clicks, null);
  assert.equal(report.products[0].share, null);
  assert.equal(report.sections[0].clicks, null);
  assert.equal(report.sections[1].clicks, 6);
});

test('disabled layouts group products as one published page', () => {
  const { buildProductReport } = loadTs('src/lib/analytics/products.ts');
  const report = buildProductReport({ ...profile, pageLayout: { ...profile.pageLayout, enabled: false } }, summary);
  assert.equal(report.sections.length, 1);
  assert.equal(report.sections[0].name, 'Published page');
  assert.equal(report.sections[0].clicks, 8);
  assert.equal(buildProductReport(null, summary).products.length, 0);
});

test('analytics authorizes before reading the current published profile', async () => {
  const calls = [];
  const { GET } = loadTs('src/app/api/analytics/route.ts', {
    '@/lib/server/analytics/read': { readTraffic: async () => { calls.push('authorized'); return { ...summary, handle: 'alice' }; } },
    '@/lib/server/profiles': { getPublishedProfile: async (handle) => { calls.push(handle); return profile; } },
  });
  const response = await GET(new Request('https://flought.test/api/analytics?handle=alice'));
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(calls, ['authorized', 'alice']);
  assert.equal(data.products.products[0].blockId, 'b');
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
});

test('a free or unauthorized request returns 403 without a published repository read', async () => {
  const { HttpError } = loadTs('src/lib/server/http.ts');
  let publishedReads = 0;
  const { GET } = loadTs('src/app/api/analytics/route.ts', {
    '@/lib/server/http': { HttpError },
    '@/lib/server/analytics/read': { readTraffic: async () => { throw new HttpError(403, 'Traffic analytics are included with Pro.'); } },
    '@/lib/server/profiles': { getPublishedProfile: async () => { publishedReads++; return profile; } },
  });
  const response = await GET(new Request('https://flought.test/api/analytics?handle=alice&plan=pro'));
  assert.equal(response.status, 403);
  assert.equal(publishedReads, 0);
  assert.equal((await response.json()).products, undefined);
});
