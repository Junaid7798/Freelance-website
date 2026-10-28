const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

function traffic(handle) {
  return { handle, days: 7, asOf: '2026-10-28T00:00:00Z', views: 10, clicks: 3, ctr: 30, daily: [], links: [], browsers: [], devices: [], countries: [] };
}
const report = { capped: false, products: [{ blockId: 'a', title: 'Cup', sectionId: 's', clicks: 3, share: 100, clicksPer100Views: 30 }],
  sections: [{ id: 's', name: 'Collection', clicks: 3, share: 100, clicksPer100Views: 30 }] };
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('product report labels measured clicks and current published grouping', () => {
  const { ProductStats } = loadTs('src/app/analytics/ProductStats.tsx');
  const markup = renderToStaticMarkup(React.createElement(ProductStats, { report }));
  assert.match(markup, /We count clicks, not purchases\./);
  assert.match(markup, /current published page/);
  assert.match(markup, /Clicks per 100/);
  assert.match(markup, /Collection/);
  assert.match(markup, /Cup/);
  assert.doesNotMatch(markup, /Revenue|Orders|Conversion/);
});

test('unavailable ratios render a dash and capped reports explain missing counts', () => {
  const { ProductStats } = loadTs('src/app/analytics/ProductStats.tsx');
  const capped = { ...report, capped: true, products: [{ ...report.products[0], clicks: null, share: null, clicksPer100Views: null }] };
  const markup = renderToStaticMarkup(React.createElement(ProductStats, { report: capped }));
  assert.match(markup, /—/);
  assert.match(markup, /100/);
  assert.match(markup, /unknown/);
  const empty = renderToStaticMarkup(React.createElement(ProductStats, { report: { ...report, products: [], sections: [] } }));
  assert.match(empty, /Publish a product/);
});

test('profile switches hide old metrics immediately and reject late traffic responses', async () => {
  const harness = studioHookHarness();
  const pending = new Map();
  const { useTrafficReport } = loadTs('src/app/analytics/useTrafficReport.ts', {
    react: harness.react, __globals: { fetch: (url) => new Promise((resolve) => pending.set(new URL(url, 'https://test').searchParams.get('handle'), resolve)) },
  });
  const render = (handle) => harness.render(() => useTrafficReport(handle));
  assert.equal(render('alice').status, 'loading');
  assert.equal(render('bob').status, 'loading');
  pending.get('bob')({ ok: true, json: async () => ({ summary: traffic('bob'), products: report }) });
  await settle();
  assert.equal(render('bob').summary.handle, 'bob');
  pending.get('alice')({ ok: true, json: async () => ({ summary: traffic('alice'), products: report }) });
  await settle();
  assert.equal(render('bob').summary.handle, 'bob');
  assert.equal(render('carol').status, 'loading');
  pending.get('carol')({ ok: false, json: async () => ({ error: 'Traffic analytics are included with Pro.' }) });
  await settle();
  assert.equal(render('carol').status, 'error');
  assert.equal(render('carol').summary, undefined);
});

test('loading another audience clears traffic and refreshes the selected published report', async () => {
  const harness = studioHookHarness();
  const pending = new Map();
  function TrafficAnalytics() { return null; }
  const { default: AnalyticsPage } = loadTs('src/app/analytics/page.tsx', {
    react: harness.react,
    '@/components/Navbar': { Navbar: () => null }, '@/components/Footer': { Footer: () => null },
    '@/components/FloughtLoading': { FloughtLoading: () => null },
    '@/lib/storage': { getActiveUsername: () => 'alice' },
    '@/lib/profileApi': { loadEditorProfile: (handle) => new Promise((resolve) => pending.set(handle, resolve)) },
    '@/lib/leads': { getStoredLeads: async () => [], exportLeadsToCsv: async () => 0 },
    './TrafficAnalytics': { TrafficAnalytics },
  });
  const render = () => harness.render(AnalyticsPage);
  const resolve = async (handle) => { pending.get(handle)({ profile: { username: handle, planStatus: 'pro' }, canEdit: true }); await settle(); };
  const stats = (tree) => studioElements(tree, (element) => element.type === TrafficAnalytics);
  const load = (handle) => {
    studioElements(render(), (element) => element.type === 'input')[0].props.onChange({ target: { value: handle } });
    studioElements(render(), (element) => element.type === 'form')[0].props.onSubmit({ preventDefault() {} });
  };
  render(); await resolve('alice');
  assert.equal(stats(render())[0]?.props.handle, 'alice');
  load('bob'); assert.equal(stats(render()).length, 0);
  load('carol'); await resolve('carol');
  assert.equal(stats(render())[0]?.props.handle, 'carol');
  await resolve('bob');
  assert.equal(stats(render())[0]?.props.handle, 'carol');
});
