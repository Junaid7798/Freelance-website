const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

function isolated(prefix) {
  const previous = process.env.FLOUGHT_DATA_DIR;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  process.env.FLOUGHT_DATA_DIR = directory;
  const cache = new Map();
  return {
    cache,
    restore() {
      if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
      else process.env.FLOUGHT_DATA_DIR = previous;
    },
  };
}

test('the editor cookie is secure only on HTTPS, including Cloudflare', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const { privateJson } = loadTs('src/lib/server/http.ts');
  const token = 'a'.repeat(64);
  const local = privateJson({ ok: true }, new Request('http://192.168.1.4/api/profiles'), token);
  assert.doesNotMatch(local.headers.get('set-cookie'), /Secure/);
  const https = privateJson({ ok: true }, new Request('https://flought.com/api/profiles'), token);
  assert.match(https.headers.get('set-cookie'), /Secure/);
  const forwarded = privateJson({ ok: true }, new Request('http://origin.internal/api/profiles', { headers: { 'x-forwarded-proto': 'https' } }), token);
  assert.match(forwarded.headers.get('set-cookie'), /Secure/);
  if (previous == null) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = previous;
});

test('a stored row owns the handle, and corrupt JSON is not found', async () => {
  const { cache, restore } = isolated('flought-published-');
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const database = loadTs('src/lib/server/database.ts', {}, cache);
    const fixture = loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex;
    assert.equal((await profiles.getPublishedProfile('alexrivera')).id, fixture.id);
    const draft = asFreeProfile({ ...fixture, displayName: 'Draft only' });
    await profiles.saveEditorProfile(draft, 'owner-a', false, 0);
    assert.equal(await profiles.getPublishedProfile('alexrivera'), null);
    database.getDatabase().prepare('UPDATE profiles SET published = ? WHERE username = ?').run('{', 'alexrivera');
    assert.equal(await profiles.getPublishedProfile('alexrivera'), null);
  } finally { restore(); }
});

test('free limits keep existing pages and stop new additions', async () => {
  const { cache, restore } = isolated('flought-free-');
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const subscribers = loadTs('src/lib/server/subscribers.ts', {}, cache);
    const entitlements = {
      ...loadTs('src/lib/server/entitlements.ts', {}, cache),
      ...loadTs('tests/fixtures/entitlements.ts', {}, cache),
    };
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'free-creator' });
    const saved = await profiles.saveEditorProfile(fixture, 'owner-a', true, 0);
    const extraLinks = fixture.blocks.concat(Array.from({ length: 16 }, (_, index) => ({
      id: 'extra-' + index, type: 'link', title: 'Extra ' + index, destinationUrl: 'https://example.com/' + index, isActive: true, sortOrder: 20 + index,
    })));
    await assert.rejects(profiles.saveEditorProfile({ ...saved.profile, blocks: extraLinks }, 'owner-a', true, saved.revision), /15 destination links/);
    const imported = await profiles.saveEditorProfile({ ...saved.profile, importedFrom: 'https://linktr.ee/free-creator' }, 'owner-a', false, saved.revision);
    assert.equal(imported.profile.importedFrom, 'https://linktr.ee/free-creator');
    const second = asFreeProfile({ ...fixture, id: 'second-page', username: 'second-page' });
    await assert.rejects(profiles.saveEditorProfile(second, 'owner-a', true, 0), /already has a published/);
    for (let index = 0; index < 25; index += 1) await subscribers.captureSubscriber('free-creator', 'person' + index + '@example.com');
    await assert.rejects(subscribers.captureSubscriber('free-creator', 'overflow@example.com'), /subscriber limit/);
    assert.equal((await subscribers.readSubscribers('free-creator', 'owner-a')).length, 25);
    await subscribers.captureSubscriber('free-creator', 'person0@example.com');
    entitlements.grantProfilePro('free-creator', 'owner@example.com');
    const mailed = await subscribers.captureSubscriber('free-creator', 'paid@example.com');
    assert.equal(mailed, undefined);
    const again = await subscribers.captureSubscriber('free-creator', 'paid@example.com');
    assert.equal(again, undefined);
    const rows = loadTs('src/lib/server/database.ts', {}, cache).getDatabase().prepare('SELECT COUNT(*) AS total FROM mail_outbox WHERE username = ?').get('free-creator');
    assert.equal(Number(rows.total), 1);
    const mail = loadTs('src/lib/server/mail/outbox.ts', {}, cache);
    let sends = 0;
    const first = await mail.deliverPendingMail(async () => { sends += 1; return 'provider-1'; });
    const secondSend = await mail.deliverPendingMail(async () => { sends += 1; return 'provider-2'; });
    assert.equal(first.sent, 1);
    assert.equal(secondSend.sent, 0);
    assert.equal(sends, 1);
  } finally { restore(); }
});

test('a custom hostname routes only after it is active for that page', async () => {
  const { cache, restore } = isolated('flought-host-');
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const entitlements = {
      ...loadTs('src/lib/server/entitlements.ts', {}, cache),
      ...loadTs('tests/fixtures/entitlements.ts', {}, cache),
    };
    const domains = loadTs('src/lib/server/domains.ts', {}, cache);
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'hosted-creator' });
    await profiles.saveEditorProfile(fixture, 'owner-a', true, 0);
    entitlements.grantProfilePro('hosted-creator');
    const pending = domains.rememberHostname('hosted-creator', 'links.example.com', 'owner-a');
    assert.equal(pending.status, 'pending');
    assert.equal(domains.resolveActiveHostname('links.example.com'), null);
    assert.equal(domains.resolveActiveHostname('other.example.com'), null);
    domains.applyHostnameStatus('links.example.com', 'active', 'active');
    assert.equal(domains.resolveActiveHostname('links.example.com'), 'hosted-creator');
    entitlements.grantProfilePro('hosted-creator');
    loadTs('src/lib/server/database.ts', {}, cache).getDatabase().prepare(`UPDATE entitlements SET status = 'inactive' WHERE username = ?`).run('hosted-creator');
    assert.equal(domains.resolveActiveHostname('links.example.com'), null);
    assert.equal(domains.normalizeHostname('example.com'), null);
  } finally { restore(); }
});

test('sqlite public profiles strip free-tier pixels and custom SEO but keep schedules', async () => {
  const { cache, restore } = isolated('flought-projection-');
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const database = loadTs('src/lib/server/database.ts', {}, cache);
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'public-strip' });
    await profiles.saveEditorProfile(fixture, 'owner-a', true, 0);
    const stored = {
      ...fixture,
      pixelConfig: { metaPixelId: '123456789012345' },
      seoConfig: { metaTitle: 'Secret title', appendUtmParams: false },
      blocks: fixture.blocks.map((block, index) => index === 0 ? { ...block, scheduleStart: '2099-01-01T00:00:00.000Z' } : block),
    };
    database.getDatabase().prepare('UPDATE profiles SET draft = ?, published = ? WHERE username = ?')
      .run(JSON.stringify(stored), JSON.stringify(stored), 'public-strip');
    const published = await profiles.getPublishedProfile('public-strip');
    assert.equal(Object.keys(published.pixelConfig || {}).length, 0);
    assert.equal(published.seoConfig.metaTitle, undefined);
    assert.equal(published.seoConfig.appendUtmParams, false);
    assert.equal(published.blocks[0].scheduleStart, '2099-01-01T00:00:00.000Z');
    const editor = await profiles.getEditorProfile('public-strip', 'owner-a');
    assert.equal(editor.profile.seoConfig.metaTitle, 'Secret title');
    database.getDatabase().prepare(`INSERT INTO entitlements (username, tier, status, notify_email) VALUES (?, 'lifetime', 'active', null)`).run('public-strip');
    const paid = await profiles.getPublishedProfile('public-strip');
    assert.equal(paid.seoConfig.metaTitle, 'Secret title');
  } finally { restore(); }
});

test('lifetime entitlements unlock subscriber export on sqlite', async () => {
  const { cache, restore } = isolated('flought-lifetime-');
  try {
    const profiles = loadTs('src/app/api/profiles/route.ts', {}, cache);
    const leads = loadTs('src/app/api/leads/route.ts', {}, cache);
    const database = loadTs('src/lib/server/database.ts', {}, cache);
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'lifetime-owner' });
    const init = await profiles.GET(new Request('http://localhost/api/profiles'));
    const cookie = init.headers.get('set-cookie').split(';')[0];
    await profiles.POST(new Request('http://localhost/api/profiles', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', cookie },
      body: JSON.stringify({ profile: fixture, publish: true, revision: 0 }),
    }));
    database.getDatabase().prepare(`INSERT INTO entitlements (username, tier, status, notify_email) VALUES (?, 'lifetime', 'active', null)`).run('lifetime-owner');
    await leads.POST(new Request('http://localhost/api/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      body: JSON.stringify({ username: 'lifetime-owner', email: 'fan@example.test' }),
    }));
    const exported = await leads.GET(new Request('http://localhost/api/leads?username=lifetime-owner&export=1', { headers: { cookie } }));
    assert.equal(exported.status, 200);
  } finally { restore(); }
});

test('a Free plan can save a brand-new imported profile', async () => {
  const { cache, restore } = isolated('flought-import-free-');
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, id: 'fresh-import-id', username: 'fresh-import' });
    const saved = await profiles.saveEditorProfile({ ...fixture, importedFrom: 'https://linktr.ee/x' }, 'owner-import', false, 0);
    assert.equal(saved.profile.importedFrom, 'https://linktr.ee/x');
  } finally { restore(); }
});

test('no migration still rejects Linktree import on the Free plan', () => {
  const dir = path.join(__dirname, '..', 'supabase', 'migrations');
  const latest = fs.readdirSync(dir).sort().map((name) => fs.readFileSync(path.join(dir, name), 'utf8'))
    .filter((sql) => /function private\.check_paid_fields/.test(sql)).pop();
  const start = latest.indexOf('function private.check_paid_fields');
  const body = latest.slice(start, latest.indexOf('$$;', latest.indexOf('as $$', start) + 5));
  assert.doesNotMatch(body, /Linktree import is included/);
  assert.doesNotMatch(body, /importedFrom/);
  assert.match(body, /Upgrade this profile to change tracking pixels/);
  assert.match(body, /scheduled visibility/);
});

test('a Free save keeps the last saved search and tracking fields', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261021160200_free_save_keeps_paid_fields.sql'), 'utf8');
  const save = migration.slice(migration.indexOf('function private.save_profile'));
  assert.match(save, /clean := private\.keep_saved_paid_fields\(clean, previous\.draft\)/);
  assert.ok(save.indexOf('keep_saved_paid_fields') < save.indexOf('check_profile_quota'));
  const { retainFreePaidFields } = loadTs('src/lib/server/entitlements.ts');
  const previous = asFreeProfile({ username: 'free-seo', blocks: [], seoConfig: { appendUtmParams: true } });
  const next = { ...previous, seoConfig: { ...previous.seoConfig, metaTitle: 'Custom title' } };
  assert.equal(retainFreePaidFields(previous, next, false).seoConfig.metaTitle, '');
  assert.equal(retainFreePaidFields(previous, next, true).seoConfig.metaTitle, 'Custom title');
});

test('checkout stays unavailable until Pro is ready and the early-customer cap is 100', () => {
  const { checkoutConfig } = loadTs('src/lib/server/billing/catalog.ts');
  const { EARLY_CUSTOMER_CAP, PRICE_CENTS } = loadTs('src/lib/pricing/catalog.ts');
  assert.equal(EARLY_CUSTOMER_CAP, 100);
  assert.equal(PRICE_CENTS.proMonthly, 600);
  assert.equal(PRICE_CENTS.proAnnual, 4800);
  assert.equal(PRICE_CENTS.proAnnualEarly, 3600);
  assert.equal(PRICE_CENTS.founderLifetime, undefined);
  assert.equal(PRICE_CENTS.lifetime, undefined);
  assert.throws(() => checkoutConfig({ DODO_ENVIRONMENT: 'test_mode', DODO_API_KEY: 'test', DODO_WEBHOOK_SECRET: 'secret', DODO_CHECKOUT_ENABLED: 'true', BILLING_RECONCILE_SECRET: 'a'.repeat(40) }), /unavailable/i);
});
