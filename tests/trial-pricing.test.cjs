const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

const root = path.join(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261023000100_trial_entitlements.sql'), 'utf8');
const DAY = 24 * 60 * 60 * 1000;
const LIVE_KEYS = ['DODO_ENVIRONMENT', 'LIVE_CHECKOUT_ENABLED', 'DODO_CHECKOUT_ENABLED', 'FLOUGHT_PRO_READY'];

function isolated(prefix) {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const cache = new Map();
  return {
    cache,
    restore() {
      if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
      else process.env.FLOUGHT_DATA_DIR = previous;
    },
  };
}

function withLiveCheckout(on) {
  const prior = {};
  for (const key of LIVE_KEYS) prior[key] = process.env[key];
  if (on) {
    process.env.DODO_ENVIRONMENT = 'live_mode';
    process.env.LIVE_CHECKOUT_ENABLED = 'true';
    process.env.DODO_CHECKOUT_ENABLED = 'true';
    process.env.FLOUGHT_PRO_READY = 'true';
  } else {
    for (const key of LIVE_KEYS) delete process.env[key];
  }
  return () => {
    for (const key of LIVE_KEYS) {
      if (prior[key] == null) delete process.env[key];
      else process.env[key] = prior[key];
    }
  };
}

function destinations(blocks) {
  return blocks.filter((block) => block.type === 'link' || block.type === 'bento_card');
}

function extraLink(index) {
  return { id: 'extra-' + index, type: 'link', title: 'Extra ' + index, destinationUrl: 'https://example.com/' + index, isActive: true, sortOrder: 40 + index };
}

test('the trial migration grants one first publish and leaves provider trials out', () => {
  assert.match(migration, /trials_enabled boolean not null default false/);
  assert.match(migration, /source in \('manual', 'dodo', 'legacy', 'trial'\)/);
  assert.ok(migration.indexOf("e.source = 'trial'") < migration.indexOf("then 'gift' else 'free'"));
  assert.match(migration, /link_floor integer := case when \(select trials_enabled from private.runtime_config where id\) then 7 else 15 end/);
  assert.match(migration, /first_publish := p_publish and publication is null/);
  const save = migration.slice(migration.indexOf('function private.save_profile'));
  assert.ok(save.indexOf('perform private.check_profile_quota') < save.indexOf("'active', 'trial'"));
  assert.match(migration, /now\(\) \+ interval '14 days'/);
  const capture = migration.slice(migration.indexOf('function public.capture_profile_lead'), migration.indexOf('function public.billing_apply_snapshot'));
  assert.match(capture, /then 5 else 25 end/);
  assert.match(capture, /This page is not collecting more addresses/);
  assert.match(capture, /planGrant' not in \('paid', 'trial'\)/);
  const billing = migration.slice(migration.indexOf('on conflict (profile_id) do update'), migration.indexOf('update public.billing_events'));
  assert.match(billing, /source = 'trial' and excluded\.status = 'active' and excluded\.tier = 'pro'/);
  assert.doesNotMatch(billing, /or public\.profile_entitlements\.source = 'trial'\s*;/);
  assert.match(migration, /e\.source = 'trial' then 'trial'/);
  assert.match(migration, /'trialsEnabled', trials_enabled/);
  assert.doesNotMatch(migration, /trial_period_days/);
  const gifts = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261021170000_gift_codes.sql'), 'utf8');
  const redeem = gifts.slice(gifts.indexOf('function public.redeem_gift_code'), gifts.indexOf('function public.admin_create_gift_codes'));
  assert.match(redeem, /source = 'manual'/);
  const endGift = gifts.slice(gifts.indexOf('function public.admin_end_gifted_plan'), gifts.indexOf('revoke all on function public.admin_end_gifted_plan'));
  assert.match(endGift, /source = 'manual'/);
  assert.doesNotMatch(endGift, /trial/);
  const traffic = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261021130000_analytics_breakdown_grouped.sql'), 'utf8');
  assert.match(traffic, /planStatus','free'\) not in \('pro','lifetime'\)/);
  const provider = fs.readFileSync(path.join(root, 'src', 'lib', 'server', 'billing', 'provider.ts'), 'utf8');
  const checkout = provider.slice(provider.indexOf('async createCheckout'), provider.indexOf('retrieve('));
  assert.match(checkout, /product_cart: \[\{ product_id: input\.providerProduct, quantity: 1 \}\]/);
  assert.match(checkout, /billing_currency: 'USD'/);
  assert.doesNotMatch(checkout, /trial/);
  const send = fs.readFileSync(path.join(root, 'src', 'lib', 'server', 'mail', 'send.ts'), 'utf8');
  assert.match(send, /https:\/\/api\.resend\.com\/emails/);
  assert.doesNotMatch(send, /trial/);
  const cloudflare = fs.readFileSync(path.join(root, 'src', 'lib', 'server', 'domains', 'cloudflareProvider.ts'), 'utf8');
  assert.match(cloudflare, /custom_hostnames/);
  assert.match(cloudflare, /method: 'POST'/);
  assert.match(cloudflare, /method: 'DELETE'/);
  assert.doesNotMatch(cloudflare, /trial/);
  const projection = fs.readFileSync(path.join(root, 'src', 'lib', 'server', 'publicProjection.ts'), 'utf8');
  assert.doesNotMatch(projection, /FLOUGHT_LIGHT/);
  const imported = fs.readFileSync(path.join(root, 'src', 'app', 'api', 'import', 'route.ts'), 'utf8');
  assert.match(imported, /planStatus: 'free'/);
  assert.match(imported, /trialEndsAt: ''/);
  assert.doesNotMatch(imported, /badgeEnabled:\s*false|TRIAL_LENGTH/);
});

test('verifyProduct still rejects a Dodo trial period', () => {
  const { verifyProduct } = loadTs('src/lib/server/billing/product.ts');
  const item = { key: 'proMonthly', providerId: 'prod_month', amount: 599, recurring: true };
  const data = { product_id: 'prod_month', is_recurring: true, price: { type: 'recurring_price', price: 599, currency: 'USD', payment_frequency_count: 1, payment_frequency_interval: 'month' } };
  assert.throws(() => verifyProduct(item, { ...data, price: { ...data.price, trial_period_days: 7 } }), /configuration/i);
  assert.doesNotThrow(() => verifyProduct(item, { ...data, price: { ...data.price, trial_period_days: 0 } }));
});

test('a first publish starts one 14-day trial, and day 15 keeps the designed page', async () => {
  const { cache, restore } = isolated('flought-trial-');
  const restoreEnv = withLiveCheckout(false);
  try {
    const profiles = loadTs('src/lib/server/profiles.ts', {}, cache);
    const subscribers = loadTs('src/lib/server/subscribers.ts', {}, cache);
    const entitlements = loadTs('src/lib/server/entitlements.ts', {}, cache);
    const domains = loadTs('src/lib/server/domains.ts', {}, cache);
    const analytics = loadTs('src/lib/server/analytics/local.ts', {}, cache);
    const database = loadTs('src/lib/server/database.ts', {}, cache);
    const http = loadTs('src/lib/server/http.ts', {}, cache);
    const profileRoutes = loadTs('src/app/api/profiles/route.ts', {}, cache);
    const leads = loadTs('src/app/api/leads/route.ts', {}, cache);
    const badge = loadTs('src/lib/planGrant.ts', {}, cache);
    const db = database.getDatabase();
    const alex = loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex;
    const init = await profileRoutes.GET(new Request('http://localhost/api/profiles'));
    const cookie = init.headers.get('set-cookie').split(';')[0];
    const owner = http.ownerSession(new Request('http://localhost/api/profiles', { headers: { cookie } })).owner;
    const trialToken = 'b'.repeat(64);
    const trialCookie = 'flought_owner=' + trialToken;
    const trialOwner = http.ownerSession(new Request('http://localhost/api/profiles', { headers: { cookie: trialCookie } })).owner;
    const page = (username) => {
      const profile = asFreeProfile({ ...alex, id: 'id-' + username, username });
      profile.themeConfig = { ...profile.themeConfig, bgColor: '#123456', badgeEnabled: false };
      profile.planStatus = 'pro';
      profile.planGrant = 'paid';
      profile.trialEndsAt = '2099-01-01T00:00:00.000Z';
      return profile;
    };
    assert.equal(entitlements.freeLinkFloor(), 15);
    assert.equal(entitlements.freeSubscriberCap(), 25);
    const closed = await profiles.saveEditorProfile(page('closed-page'), owner, true, 0);
    assert.equal(db.prepare('SELECT username FROM entitlements WHERE username = ?').get('closed-page'), undefined);
    assert.equal(closed.profile.planGrant, 'free');
    assert.equal(closed.profile.planStatus, 'free');

    restoreEnv();
    const turnOn = withLiveCheckout(true);
    try {
      assert.equal(entitlements.trialsOpen(), true);
      assert.equal(entitlements.freeLinkFloor(), 5);
      assert.equal(entitlements.freeSubscriberCap(), 5);
      const republished = await profiles.saveEditorProfile(closed.profile, owner, true, closed.revision);
      assert.equal(db.prepare('SELECT username FROM entitlements WHERE username = ?').get('closed-page'), undefined);
      assert.equal(republished.profile.planGrant, 'free');

      const drafted = await profiles.saveEditorProfile(page('trial-page'), trialOwner, false, 0);
      assert.equal(db.prepare('SELECT source FROM entitlements WHERE username = ?').get('trial-page'), undefined);
      const started = await profiles.saveEditorProfile({
        ...drafted.profile, planStatus: 'pro', planGrant: 'paid', trialEndsAt: '2099-01-01T00:00:00.000Z',
      }, trialOwner, true, drafted.revision);
      const row = db.prepare('SELECT tier, status, source, ends_at FROM entitlements WHERE username = ?').get('trial-page');
      const remaining = Date.parse(row.ends_at) - Date.now();
      assert.equal(row.tier, 'pro');
      assert.equal(row.status, 'active');
      assert.equal(row.source, 'trial');
      assert.ok(remaining > 13 * DAY && remaining < 15 * DAY);
      assert.equal(started.profile.planGrant, 'trial');
      assert.equal(started.profile.planStatus, 'pro');
      assert.equal(started.profile.trialEndsAt, row.ends_at);
      const stored = JSON.parse(db.prepare('SELECT draft FROM profiles WHERE username = ?').get('trial-page').draft);
      assert.equal(stored.planStatus, 'free');
      assert.equal(stored.trialEndsAt, '');

      const again = await profiles.saveEditorProfile(started.profile, trialOwner, true, started.revision);
      assert.equal(db.prepare('SELECT ends_at FROM entitlements WHERE username = ?').get('trial-page').ends_at, row.ends_at);
      const grown = destinations(again.profile.blocks).concat([extraLink(1), extraLink(2), extraLink(3), extraLink(4), extraLink(5), extraLink(6)]);
      const wide = await profiles.saveEditorProfile({
        ...again.profile,
        blocks: again.profile.blocks.concat([extraLink(1), extraLink(2), extraLink(3), extraLink(4), extraLink(5), extraLink(6)]).map((block, index) => (
          index === 0 ? { ...block, scheduleStart: '2099-01-01T00:00:00.000Z' } : block
        )),
        pixelConfig: { metaPixelId: '123456789012345' },
        seoConfig: { ...(again.profile.seoConfig || {}), metaTitle: 'Kept title' },
        importedFrom: 'https://linktr.ee/trial-page',
      }, trialOwner, true, again.revision);
      assert.equal(destinations(wide.profile.blocks).length, grown.length);
      db.prepare('UPDATE entitlements SET notify_email = ? WHERE username = ?').run('owner@example.com', 'trial-page');
      for (let index = 0; index < 6; index += 1) await subscribers.captureSubscriber('trial-page', 'reader' + index + '@example.com');
      assert.equal(Number(db.prepare('SELECT COUNT(*) AS total FROM mail_outbox WHERE username = ?').get('trial-page').total), 6);
      assert.equal(analytics.readLocalTraffic('trial-page', 7, trialOwner).handle, 'trial-page');
      const exported = await leads.GET(new Request('http://localhost/api/leads?username=trial-page&export=1', { headers: { cookie: trialCookie } }));
      assert.equal(exported.status, 200);
      assert.throws(() => domains.rememberHostname('trial-page', 'links.example.com', trialOwner), /paid subscription/);
      const during = await profiles.getPublishedProfile('trial-page');
      assert.equal(during.themeConfig.bgColor, '#123456');
      assert.equal(badge.showsFloughtBadge(during, during.themeConfig.badgeEnabled), false);
      assert.equal(during.seoConfig.metaTitle, 'Kept title');

      db.prepare(`UPDATE entitlements SET ends_at = ? WHERE username = ?`).run('2000-01-01T00:00:00.000Z', 'trial-page');
      const expired = await profiles.getPublishedProfile('trial-page');
      assert.equal(expired.planStatus, 'free');
      assert.equal(expired.planGrant, 'free');
      assert.equal(expired.themeConfig.bgColor, '#123456');
      assert.equal(expired.blocks[0].scheduleStart, '2099-01-01T00:00:00.000Z');
      assert.equal(destinations(expired.blocks).length, grown.length);
      assert.equal(badge.showsFloughtBadge(expired, expired.themeConfig.badgeEnabled), true);
      assert.equal(expired.seoConfig.metaTitle, undefined);
      assert.equal(Object.keys(expired.pixelConfig || {}).length, 0);
      const editor = await profiles.getEditorProfile('trial-page', trialOwner);
      assert.equal(editor.profile.seoConfig.metaTitle, 'Kept title');
      await assert.rejects(profiles.saveEditorProfile({
        ...editor.profile, blocks: editor.profile.blocks.concat([extraLink(99)]),
      }, trialOwner, true, editor.revision), /5 destination links/);
      const kept = editor.profile.blocks.filter((block) => block.type !== 'link' && block.type !== 'bento_card');
      const four = destinations(editor.profile.blocks).slice(0, 4);
      const reduced = await profiles.saveEditorProfile({ ...editor.profile, blocks: kept.concat(four) }, trialOwner, true, editor.revision);
      const five = await profiles.saveEditorProfile({
        ...reduced.profile, blocks: reduced.profile.blocks.concat([extraLink(5)]),
      }, trialOwner, true, reduced.revision);
      assert.equal(destinations(five.profile.blocks).length, 5);
      await assert.rejects(profiles.saveEditorProfile({
        ...five.profile, blocks: five.profile.blocks.concat([extraLink(6)]),
      }, trialOwner, true, five.revision), /5 destination links/);
      await assert.rejects(subscribers.captureSubscriber('trial-page', 'overflow@example.com'), /not collecting more addresses/);
      assert.equal((await subscribers.readSubscribers('trial-page', trialOwner)).length, 6);
      assert.throws(() => analytics.readLocalTraffic('trial-page', 7, trialOwner), /included with Pro/);
      const afterTrial = await leads.GET(new Request('http://localhost/api/leads?username=trial-page&export=1', { headers: { cookie: trialCookie } }));
      assert.equal(afterTrial.status, 200);
      const reimported = await profiles.saveEditorProfile({
        ...five.profile, importedFrom: 'https://linktr.ee/someone-else',
      }, trialOwner, false, five.revision);
      assert.equal(reimported.profile.importedFrom, 'https://linktr.ee/someone-else');

      for (let index = 0; index < 5; index += 1) await subscribers.captureSubscriber('closed-page', 'person' + index + '@example.com');
      await assert.rejects(subscribers.captureSubscriber('closed-page', 'sixth@example.com'), /not collecting more addresses/);
      assert.equal((await subscribers.readSubscribers('closed-page', owner)).length, 5);
      assert.equal(Number(db.prepare('SELECT COUNT(*) AS total FROM mail_outbox WHERE username = ?').get('closed-page').total), 0);

      db.prepare(`UPDATE entitlements SET source = 'manual', tier = 'pro', status = 'active', ends_at = NULL WHERE username = ?`).run('trial-page');
      const gift = await profiles.getPublishedProfile('trial-page');
      assert.equal(gift.planGrant, 'gift');
      assert.equal(badge.showsFloughtBadge(gift, gift.themeConfig.badgeEnabled), true);
      assert.equal(entitlements.mailEligible('trial-page'), false);
      assert.throws(() => domains.rememberHostname('trial-page', 'links.example.com', trialOwner), /paid subscription/);
      db.prepare(`UPDATE entitlements SET source = 'dodo', tier = 'pro', status = 'active', ends_at = NULL WHERE username = ?`).run('trial-page');
      assert.equal((await profiles.getPublishedProfile('trial-page')).planGrant, 'paid');
      assert.equal(domains.rememberHostname('trial-page', 'links.example.com', trialOwner).status, 'pending');
    } finally { turnOn(); }
  } finally {
    restoreEnv();
    restore();
  }
});

test('the post-trial migration stops new links at 5 and keeps the legacy floor before trials', () => {
  const next = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261024000500_post_trial_five_links.sql'), 'utf8');
  assert.match(next, /link_floor integer := case when \(select trials_enabled from private.runtime_config where id\) then 5 else 15 end/);
  assert.match(next, /Free profiles support up to 5 destination links/);
  assert.match(next, /greatest\(link_floor, previous_links\)/);
  assert.match(next, /revoke all on function private.check_profile_quota/);
  assert.doesNotMatch(next, /\b7\b/);
});
