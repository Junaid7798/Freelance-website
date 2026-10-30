const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const scope = 'account:11111111-1111-4111-8111-111111111111';
const owned = (username, recoveryScope = scope) => ({ profile: { username }, canEdit: true, recoveryScope });

function selection(latest, selected, activeHandle) {
  const calls = [];
  const scopes = [];
  const api = loadTs('src/app/analytics/loadAudienceProfile.ts', {
    '@/lib/profileApi': { loadEditorProfile: async handle => { calls.push(handle); return handle ? selected : latest; } },
    '@/lib/profileDraftStorage': { getActiveUsername: value => { scopes.push(value); return activeHandle; } },
  });
  return { ...api, calls, scopes };
}

test('audience loads the active handle from the server-verified account scope', async () => {
  const fixture = selection(owned('latest'), owned('active'), 'active');
  assert.equal((await fixture.loadAudienceProfile()).profile.username, 'active');
  assert.deepEqual(fixture.scopes, [scope]);
  assert.deepEqual(fixture.calls, [undefined, 'active']);
});

test('stale and non-owned active handles recover to the latest owned profile', async () => {
  for (const selected of [{ profile: null, canEdit: true, recoveryScope: scope }, { ...owned('stale'), canEdit: false }]) {
    const fixture = selection(owned('latest'), selected, 'stale');
    assert.equal((await fixture.loadAudienceProfile()).profile.username, 'latest');
  }
});

test('legacy and anonymous responses retain active-profile selection', async () => {
  for (const recoveryScope of ['legacy', undefined]) {
    const latest = { ...owned('latest'), recoveryScope };
    const selected = { ...owned('active'), recoveryScope };
    const fixture = selection(latest, selected, 'active');
    assert.equal((await fixture.loadAudienceProfile()).profile.username, 'active');
    assert.deepEqual(fixture.scopes, ['legacy']);
  }
});

test('empty active handles use owner latest and manual selection does not use browser keys', async () => {
  const fixture = selection(owned('latest'), owned('manual'), '');
  assert.equal((await fixture.loadAudienceProfile()).profile.username, 'latest');
  assert.equal((await fixture.loadAudienceProfile('manual')).profile.username, 'manual');
  assert.deepEqual(fixture.scopes, [scope]);
});

test('account changes during automatic and manual selection fail closed', async () => {
  for (const requested of [undefined, 'active']) {
    const fixture = selection(owned('latest'), owned('active', 'account:22222222-2222-4222-8222-222222222222'), 'active');
    await assert.rejects(fixture.loadAudienceProfile(requested), /account changed/i);
  }
});

test('manual selection preserves a missing or non-owned result instead of showing another page', async () => {
  const selected = { ...owned('someone-else'), canEdit: false };
  const fixture = selection(owned('latest'), selected, 'latest');
  assert.equal((await fixture.loadAudienceProfile('someone-else')).canEdit, false);
  assert.deepEqual(fixture.scopes, []);
});

test('missing-profile page retains the handle loader and exposes load errors', () => {
  const states = [null, '', 'Could not load subscribers.', '', false, false, true];
  const Empty = () => null;
  const { default: Page } = loadTs('src/app/analytics/page.tsx', {
    react: { ...React, useEffect: () => {}, useRef: () => ({ current: 0 }), useState: () => [states.shift(), () => {}] },
    '@/components/Navbar': { Navbar: Empty }, '@/components/Footer': { Footer: Empty },
    './TrafficAnalytics': { TrafficAnalytics: Empty },
    './loadAudienceProfile': { loadAudienceProfile: async () => ({ profile: null }) },
  });
  const html = renderToStaticMarkup(React.createElement(Page));
  assert.match(html, /No page to measure yet/);
  assert.match(html, /Profile handle/);
  assert.match(html, /Load subscribers/);
  assert.match(html, /Could not load subscribers/);
});
