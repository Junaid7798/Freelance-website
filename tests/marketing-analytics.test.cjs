const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const ga = loadTs('src/lib/analytics/marketingAnalytics.ts');

test('Google Analytics runs only on Flought marketing pages', () => {
  for (const path of ['/', '/pricing', '/pricing/', '/account', '/templates', '/templates/persona', '/for', '/for/musicians']) {
    assert.equal(ga.isMarketingPath(path), true, path);
  }
  for (const path of ['/studio', '/studio/', '/account/confirm', '/account/reset', '/auth/callback', '/analytics', '/admin', '/api/health', '/terms', '/privacy', '/some-creator', '/pricing-x', '/forbidden', '', 'pricing']) {
    assert.equal(ga.isMarketingPath(path), false, path);
  }
});

test('Google never sees query strings except the sign-up marker', () => {
  assert.equal(ga.gaPagePath('/pricing', '?utm_source=x&token=secret'), '/pricing');
  assert.equal(ga.gaPagePath('/account', '?mode=sign-up&next=%2Fstudio'), '/account?mode=sign-up');
  assert.equal(ga.gaPagePath('/account', '?mode=reset&token_hash=abc'), '/account');
  assert.equal(ga.gaPagePath('/for/musicians/', ''), '/for/musicians');
});

test('analytics cookies are denied by default in the EEA, UK and Switzerland', () => {
  for (const code of ['DE', 'FR', 'IE', 'GB', 'CH', 'NO']) assert.ok(ga.CONSENT_DENIED_REGIONS.includes(code), code);
  for (const code of ['US', 'IN', 'PK', 'AE']) assert.ok(!ga.CONSENT_DENIED_REGIONS.includes(code), code);
  assert.equal(ga.GA_MEASUREMENT_ID, 'G-EKDLXTRKWV');
});

test('the analytics component never sends advertising signals or automatic page views and is mounted once in the root layout', () => {
  const component = fs.readFileSync('src/components/metrics/MarketingAnalytics.tsx', 'utf8');
  assert.match(component, /send_page_view: false/);
  assert.match(component, /allow_google_signals: false/);
  assert.match(component, /ad_storage: 'denied'/);
  assert.match(component, /ga-disable-/);
  const layout = fs.readFileSync('src/app/layout.tsx', 'utf8');
  assert.equal((layout.match(/<MarketingAnalytics \/>/g) || []).length, 1);
});

test('the legal pages disclose Google Analytics on marketing pages', () => {
  const privacy = fs.readFileSync('src/app/privacy/page.tsx', 'utf8');
  const cookies = fs.readFileSync('src/app/privacy/cookies/page.tsx', 'utf8');
  assert.match(privacy, /Google Analytics 4/);
  assert.match(cookies, /_ga_EKDLXTRKWV/);
  assert.doesNotMatch(privacy + cookies, /does not load advertising or third-party analytics/);
  assert.doesNotMatch(cookies, /load third-party analytics on its own pages/);
});

test('only a handle-shaped ref from the badge is passed on as the referrer', () => {
  assert.equal(ga.badgeReferrer('?ref=JaneDoe&archetype=sound'), 'janedoe');
  assert.equal(ga.badgeReferrer('?ref=audit&handle=x'), 'audit');
  assert.equal(ga.badgeReferrer(''), null);
  assert.equal(ga.badgeReferrer('?ref='), null);
  assert.equal(ga.badgeReferrer('?ref=a b'), null);
  assert.equal(ga.badgeReferrer('?ref=' + 'a'.repeat(41)), null);
  assert.equal(ga.badgeReferrer('?ref=https://evil.example'), null);
});
