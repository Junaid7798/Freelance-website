const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const next = { NextResponse: Response, NextRequest: Request };
const jsonRequest = (url, body, headers = {}) => new Request(`https://flought.test${url}`, {
  method: 'POST', headers: { 'content-type': 'application/json', Origin: 'https://flought.test', ...headers }, body: JSON.stringify(body),
});
const profileHtml = (account, links) => `<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { account, links } } })}</script>`;

test('Linktree input supports trimmed handles and advertised URL forms', () => {
  const { normalizeLinktreeHandle } = loadTs('src/lib/linktreeInput.ts');
  for (const value of [' @Alice ', ' linktr.ee/Alice ', ' https://www.linktr.ee/Alice/?from=share ']) {
    assert.equal(normalizeLinktreeHandle(value), 'alice');
  }
  for (const value of ['linktr.ee', 'www.linktr.ee', 'https://linktr.ee.evil.test/alice', 'https://u:p@linktr.ee/alice', 'linktr.ee/alice/post', 'studio', '__proto__']) {
    assert.equal(normalizeLinktreeHandle(value), null);
  }
});

test('scraping keeps real avatars, sibling links, and safe destinations', () => {
  const { parseScrapedProfile } = loadTs('src/app/api/import/scrape.ts');
  const html = profileHtml({ pageTitle: 'Alice', profilePictureUrl: ' https://cdn.test/alice(1).jpg ' }, [
    { title: 'Shop', url: ' https://shop.test/alice ' }, { title: 'Bad', url: 'javascript:alert(1)' },
  ]);
  const profile = parseScrapedProfile(html, 'alice');
  assert.equal(profile.avatarUrl, 'https://cdn.test/alice(1).jpg');
  assert.equal(profile.blocks.length, 1);
  assert.equal(profile.blocks[0].destinationUrl, 'https://shop.test/alice');
  assert.throws(() => parseScrapedProfile('<html>Unavailable</html>', 'alice'), /could not be read/);
});

test('import errors stay errors and all layouts preserve scraped avatars', async () => {
  const mocks = { 'next/server': next, __globals: { fetch: async () => new Response('missing', { status: 404 }) } };
  const { POST } = loadTs('src/app/api/import/route.ts', mocks);
  const failed = await POST(jsonRequest('/api/import', { url: 'linktr.ee/alice' }));
  assert.equal(failed.status, 404);
  const body = await failed.json();
  assert.equal(body.success, false);
  assert.equal('profile' in body, false);
  for (const archetype of ['bento', 'editorial', 'sonic', 'local']) {
    const route = loadTs('src/app/api/import/route.ts', { 'next/server': next, __globals: {
      fetch: async () => new Response(profileHtml({ pageTitle: 'Alice', profilePictureUrl: 'https://cdn.test/alice.jpg', links: [] })),
    } });
    const response = await route.POST(jsonRequest('/api/import', { handle: 'alice', archetype }));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).profile.avatarUrl, 'https://cdn.test/alice.jpg');
  }
});

test('import deadline covers stalled bodies and refuses oversized pages', async () => {
  const deadlines = [];
  const { scrapeLinktree } = loadTs('src/app/api/import/scrape.ts', { __globals: {
    fetch: async () => ({ ok: true, status: 200, headers: new Headers(), body: {
      getReader: () => ({ read: () => new Promise(() => {}), releaseLock() {} }),
    } }),
    setTimeout: (callback) => { deadlines.push(callback); return 1; }, clearTimeout() {},
  } });
  const pending = scrapeLinktree('alice');
  deadlines[0]();
  await assert.rejects(pending, /too long/);
  const oversized = loadTs('src/app/api/import/scrape.ts', { __globals: {
    fetch: async () => new Response('oversized', { headers: { 'content-length': '1048577' } }),
  } });
  await assert.rejects(oversized.scrapeLinktree('alice'), /oversized/);
});

test('smart hrefs tag web destinations by default and retain explicit campaigns', () => {
  const { getSmartLinkHref, safeImageUrl, safeCssImageUrl } = loadTs('src/lib/deepLinks.ts');
  const url = new URL(getSmartLinkHref(' https://shop.test/item?utm_source=partner ', { username: 'alice' }));
  assert.equal(url.searchParams.get('utm_source'), 'partner');
  assert.equal(url.searchParams.get('utm_medium'), 'bio');
  assert.equal(url.searchParams.get('utm_campaign'), 'alice');
  assert.equal(getSmartLinkHref(' https://shop.test/item ', { appendUtm: false }), 'https://shop.test/item');
  assert.equal(getSmartLinkHref('javascript:alert(1)'), '#');
  assert.equal(safeImageUrl("https://cdn.test/creator's(1).jpg"), "https://cdn.test/creator's(1).jpg");
  assert.equal(safeCssImageUrl("https://cdn.test/creator's(1).jpg"), 'https://cdn.test/creator%27s%281%29.jpg');
});

test('native links preserve content and leave unsupported routes on the web', () => {
  const { convertToNativeDeepLink } = loadTs('src/lib/nativeLinks.ts');
  assert.equal(convertToNativeDeepLink('https://x.com/alice/status/123456789'), 'twitter://status?id=123456789');
  assert.equal(convertToNativeDeepLink('https://t.me/channel/42'), 'tg://resolve?domain=channel&post=42');
  for (const url of ['https://instagram.com/p/post-id', 'https://x.com/alice/status/123/photo/1', 'https://t.me/c/123/42',
    'https://youtube.com/playlist?v=abcdef12345', 'https://youtu.be/abcdef12345?t=10']) {
    assert.equal(convertToNativeDeepLink(url), null);
  }
});

test('modified clicks keep anchor navigation and web fallbacks use the tagged href', () => {
  const window = { location: { href: 'https://flought.test/alice', pathname: '/alice' } };
  const beacons = [];
  const links = loadTs('src/lib/deepLinks.ts', { __globals: {
    window, navigator: { sendBeacon: (...args) => beacons.push(args) }, document: { referrer: 'https://instagram.com/', hidden: false },
    crypto: { randomUUID: () => 'delivery-key-alice-1' },
  } });
  const event = { currentTarget: { href: '', target: '', hasAttribute: () => false }, ctrlKey: true, button: 0,
    preventDefault() { this.defaultPrevented = true; }, defaultPrevented: false };
  links.handleSmartLinkClick(event, 'https://open.spotify.com/track/abc123', 'track-1', { username: 'alice' });
  assert.equal(event.defaultPrevented, false);
  assert.equal(window.location.href, 'https://flought.test/alice');
  assert.equal(new URL(event.currentTarget.href).searchParams.get('utm_source'), 'flought');
  assert.equal(beacons.length, 1);
});

test('interactive preview navigation works without sending click telemetry', () => {
  const window = { location: { href: 'https://flought.test/alice' } };
  const beacons = [];
  const { handleSmartLinkClick } = loadTs('src/lib/deepLinks.ts', { __globals: {
    window, navigator: { sendBeacon: (...args) => beacons.push(args) },
    document: { referrer: '', hidden: false }, setTimeout: () => 1,
  } });
  const event = { currentTarget: { href: '', target: '_self', hasAttribute: () => false }, button: 0,
    preventDefault() { this.defaultPrevented = true; }, defaultPrevented: false };
  handleSmartLinkClick(event, 'https://x.com/alice/status/123456789', 'post', { track: false });
  assert.equal(beacons.length, 0);
  assert.equal(event.defaultPrevented, true);
  assert.equal(window.location.href, 'twitter://status?id=123456789');
  assert.equal(new URL(event.currentTarget.href).searchParams.get('utm_source'), 'flought');
});

test('sample drafts get independent identities and never mutate flagship data', () => {
  const { createSampleProfile } = loadTs('src/components/importer/sampleProfiles.ts', { __globals: { structuredClone, crypto: { randomUUID } } });
  const first = createSampleProfile('alex');
  const second = createSampleProfile('alex');
  assert.notEqual(first.username, second.username);
  assert.match(first.username, /-sample-/);
  first.blocks.length = 0;
  assert.ok(second.blocks.length > 0);
  assert.equal(createSampleProfile('constructor'), null);
});

test('pixel initialization and page views deduplicate equal settings per visit', () => {
  const scripts = new Map();
  const window = { location: { href: 'https://flought.test/alice' } };
  const document = { title: 'Alice', getElementById: (id) => scripts.get(id), createElement: () => ({}),
    head: { appendChild: (script) => scripts.set(script.id, script) } };
  const { normalizePixelIds, trackPixelVisit } = loadTs('src/lib/pixels/tracker.ts', { __globals: { window, document } });
  const config = { metaPixelId: '123456789', tiktokPixelId: 'C8JK2L9MNQ012', ga4MeasurementId: 'G-ABCDE123' };
  const visit = {};
  assert.equal(trackPixelVisit(normalizePixelIds(config), visit), true);
  trackPixelVisit(normalizePixelIds({ ...config }), visit);
  assert.equal(scripts.size, 3);
  assert.equal(window.fbq.queue.filter((event) => event[0] === 'init').length, 1);
  assert.equal(window.fbq.queue.filter((event) => event[0] === 'trackSingle').length, 1);
  assert.equal(window.ttq.instance(config.tiktokPixelId).filter((event) => event[0] === 'page').length, 1);
  trackPixelVisit(normalizePixelIds(config), {});
  assert.equal(window.fbq.queue.filter((event) => event[0] === 'init').length, 1);
  assert.equal(window.fbq.queue.filter((event) => event[0] === 'trackSingle').length, 2);
});

test('sample telemetry uses inbound source, keeps page separate and logs no payload', async () => {
  const logs = [];
  const { POST } = loadTs('src/app/api/track/route.ts', { 'next/server': next, __globals: { console: { log: (...args) => logs.push(args), error: (...args) => logs.push(args) } } });
  const response = await POST(jsonRequest('/api/track', {
    ref: 'https://www.instagram.com/alice?private=secret', pageUrl: 'https://flought.test/alice', destination: 'https://shop.test/',
  }, { referer: 'https://flought.test/alice' }));
  const data = await response.json();
  assert.equal(data.sample, true);
  assert.equal(data.persisted, false);
  assert.equal(data.source, 'www.instagram.com');
  assert.equal(data.page, 'https://flought.test/alice');
  assert.equal(logs.length, 0);
  const invalid = await POST(new Request('https://flought.test/api/track', { method: 'POST', headers: { 'content-type': 'application/json', Origin: 'https://flought.test' }, body: '{' }));
  assert.equal(invalid.status, 400);
});

function hookRenderer(file, name, mocks = {}) {
  const state = []; let index = 0;
  const react = { useState: (initial) => { const key = index++; if (!(key in state)) state[key] = initial; return [state[key], (value) => { state[key] = value; }]; } };
  const hook = loadTs(file, { ...mocks, react })[name];
  return () => { index = 0; return hook(); };
}

test('import saves drafts into the active recovery scope', async () => {
  const profile = { ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, blocks: [] };
  const ACCOUNT = 'account:33333333-3333-4333-8333-333333333333';
  const scopes = [];
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => ACCOUNT },
    '@/lib/storage': { saveProfile: (draft, scope) => { scopes.push(scope); return { success: true }; } },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => Response.json({ success: true, profile }) },
  });
  await render().importProfile('alice');
  assert.deepEqual(scopes, [ACCOUNT]);
  assert.equal(render().claimedProfile?.username, profile.username);
});

test('import without an account keeps the legacy recovery scope', async () => {
  const profile = { ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, blocks: [] };
  const scopes = [];
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: (draft, scope) => { scopes.push(scope); return { success: true }; } },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => Response.json({ success: true, profile }) },
  });
  await render().importProfile('alice');
  assert.deepEqual(scopes, ['legacy']);
});

test('import storage failure stays retryable and never claims an imported profile', async () => {
  const profile = { ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, blocks: [] };
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: () => ({ success: false, error: 'Draft storage is full.' }) },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => Response.json({ success: true, profile }) },
  });
  await render().importProfile('alice');
  assert.equal(render().error, 'Draft storage is full.');
  assert.equal(render().claimedProfile, null);
  assert.equal(render().loading, false);
});

test('audit response parsing distinguishes sample scores from lab measurements', async () => {
  const { parseAuditResponse } = loadTs('src/components/audit/auditResponse.ts');
  const { POST } = loadTs('src/app/api/audit/route.ts', { 'next/server': next });
  const samplePayload = await (await POST(jsonRequest('/api/audit', { url: 'linktr.ee/alice' }))).json();
  const sample = parseAuditResponse(samplePayload);
  assert.equal(sample?.sample, true);
  assert.match(sample?.note || '', /Illustrative/i);
  const lab = parseAuditResponse({ success: true, sample: false, note: 'PageSpeed lab measurement for mobile.', report: samplePayload.report });
  assert.equal(lab?.sample, false);
  assert.match(lab?.note || '', /PageSpeed lab/);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { AuditResults } = loadTs('src/components/audit/AuditResults.tsx', { 'next/link': 'a', '@phosphor-icons/react/dist/csr/ArrowRight': { ArrowRight: () => null }, '@phosphor-icons/react/dist/csr/WarningCircle': { WarningCircle: () => null } });
  assert.match(renderToStaticMarkup(React.createElement(AuditResults, { report: lab.report, sample: false, note: lab.note })), /Lab measurement from PageSpeed Insights/);
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(AuditResults, { report: sample.report, sample: true, note: sample.note })), /Lab measurement from PageSpeed Insights/);
  assert.match(renderToStaticMarkup(React.createElement(AuditResults, { report: sample.report, sample: true, note: sample.note })), /Sample link breakdown/);
});

test('audit failure removes the previous report and shows the server error', async () => {
  const { POST } = loadTs('src/app/api/audit/route.ts', { 'next/server': next });
  const report = (await (await POST(jsonRequest('/api/audit', { url: 'linktr.ee/alice' }))).json()).report;
  const results = [{ success: true, report }, { success: false, error: 'Service unavailable. Try again.' }];
  const render = hookRenderer('src/components/audit/useAudit.ts', 'useAudit', { __globals: { fetch: async () => Response.json(results.shift()) } });
  await render().runAudit('linktr.ee/alice');
  assert.ok(render().report);
  await render().runAudit('linktr.ee/another');
  assert.equal(render().report, null);
  assert.equal(render().error, 'Service unavailable. Try again.');
  assert.equal((await POST(jsonRequest('/api/audit', { url: 'linktr.ee.evil.test/alice' }))).status, 400);
});

function scrapeWith(responses) {
  const calls = [];
  const html = '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: { account: { pageTitle: 'Alice' }, links: [] } } }) + '</script>';
  const { scrapeLinktree } = loadTs('src/app/api/import/scrape.ts', { __globals: {
    fetch: async () => {
      calls.push(1);
      const next = responses[Math.min(calls.length - 1, responses.length - 1)];
      if (next === 'reset') throw new TypeError('fetch failed');
      return new Response(next === 200 ? html : 'blocked', { status: next });
    },
    // The overall deadline never fires here; the short pauses between tries run at once.
    setTimeout: (callback, delay) => { if (delay < 1000) queueMicrotask(callback); return 1; }, clearTimeout() {},
  } });
  return { scrapeLinktree, calls };
}

test('a reset connection or a blocked answer is retried and the next good answer wins', async () => {
  for (const first of ['reset', 403, 429, 503]) {
    const { scrapeLinktree, calls } = scrapeWith([first, first, 200]);
    assert.equal((await scrapeLinktree('alice')).displayName, 'Alice', String(first));
    assert.equal(calls.length, 3, String(first));
  }
});

test('a missing profile or a redirect is a real answer and is not retried', async () => {
  const missing = scrapeWith([404, 200]);
  await assert.rejects(missing.scrapeLinktree('nobody'), /not found/);
  assert.equal(missing.calls.length, 1);
  const moved = scrapeWith([301, 200]);
  await assert.rejects(moved.scrapeLinktree('alice'), /redirects elsewhere/);
  assert.equal(moved.calls.length, 1);
});

test('three refusals in a row say Linktree is not answering and point to Studio', async () => {
  const { scrapeLinktree, calls } = scrapeWith(['reset', 403, 'reset']);
  await assert.rejects(scrapeLinktree('alice'), /not answering right now.*by hand in Studio/);
  assert.equal(calls.length, 3);
});

test('the import request is browser-shaped, names Flought and sends language and accept headers', async () => {
  let seen;
  const html = '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: { account: { pageTitle: 'Alice' }, links: [] } } }) + '</script>';
  const { scrapeLinktree } = loadTs('src/app/api/import/scrape.ts', { __globals: {
    fetch: async (_url, init) => { seen = init.headers; return new Response(html, { status: 200 }); },
  } });
  await scrapeLinktree('alice');
  assert.match(seen['User-Agent'], /^Mozilla\/5\.0 \(.*\) AppleWebKit.*Chrome\/.*FloughtImport\/1\.0/);
  assert.match(seen.Accept, /text\/html/);
  assert.ok(seen['Accept-Language']);
});
