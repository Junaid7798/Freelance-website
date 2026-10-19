const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('traffic input accepts only bounded delivery metadata', () => {
  const { parseTrafficInput } = loadTs('src/lib/analytics/event.ts');
  const valid = { kind: 'link_click', handle: 'alice', blockId: 'shop', deliveryKey: 'delivery-00000001' };
  assert.equal(parseTrafficInput(valid).blockId, 'shop');
  for (const input of [{ ...valid, kind: 'purchase' }, { ...valid, handle: 'studio' },
    { ...valid, deliveryKey: 'x'.repeat(129) }, { ...valid, blockId: '' },
    { ...valid, destination: 'https://private.test/?token=secret' }, { ...valid, timestamp: 1 }]) {
    assert.throws(() => parseTrafficInput(input));
  }
});

test('ingestion resolves a visible published block before durable delivery', async () => {
  const { acceptTraffic } = loadTs('src/lib/server/analytics/ingest.ts');
  const input = { kind: 'link_click', handle: 'alice', blockId: 'shop', deliveryKey: 'delivery-00000001' };
  let writes = 0;
  const published = { blocks: [{ id: 'shop', type: 'link', isActive: true, destinationUrl: 'https://shop.test/' }] };
  const store = { published: async () => published, ingest: async () => { writes++; return { accepted: true, duplicate: writes > 1 }; } };
  assert.equal((await acceptTraffic(input, store)).duplicate, false);
  assert.equal((await acceptTraffic(input, store)).duplicate, true);
  for (const block of [null, { ...published.blocks[0], isActive: false },
    { ...published.blocks[0], scheduleStart: '2099-01-01T00:00:00Z' },
    { ...published.blocks[0], type: 'header_text' }, { ...published.blocks[0], destinationUrl: 'javascript:bad()' }]) {
    await assert.rejects(acceptTraffic(input, { ...store, published: async () => ({ blocks: block ? [block] : [] }) }));
  }
  await assert.rejects(acceptTraffic(input, { ...store, published: async () => null }));
  assert.equal(writes, 2);
});

test('page beacon only emits on exact public path and keeps destination data out', async () => {
  const sent = [];
  const window = { location: { pathname: '/alice' } };
  const { sendTraffic } = loadTs('src/lib/analytics/client.ts', { __globals: {
    window, navigator: { sendBeacon: (...args) => { sent.push(args); return true; } }, crypto: { randomUUID: () => 'uuid-delivery-00001' },
  } });
  assert.equal(sendTraffic('page_view', 'alice', undefined, 'delivery-00000001'), true);
  assert.equal(sendTraffic('link_click', 'alice', 'shop'), true);
  for (const path of ['/studio', '/gallery', '/alice/preview', '/audit', '/']) {
    window.location.pathname = path;
    assert.equal(sendTraffic('page_view', 'alice'), false);
  }
  const payload = JSON.parse(await sent[1][1].text());
  assert.deepEqual(Object.keys(payload).sort(), ['blockId', 'deliveryKey', 'handle', 'kind']);
});

test('aggregate decoding defines CTR from accepted events, including zero views', () => {
  const { decodeSummary } = loadTs('src/lib/analytics/summary.ts');
  const summary = decodeSummary({ handle: 'alice', days: 7, asOf: '2026-10-19T00:00:00Z',
    daily: [{ day: '2026-10-19', views: 0, clicks: 3 }], links: [{ blockId: 'shop', clicks: 3 }] });
  assert.equal(summary.ctr, 0);
  assert.equal(summary.clicks, 3);
  assert.throws(() => decodeSummary({ daily: [{ views: -1 }] }));
});
