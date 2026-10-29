const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { builderProfile } = require('./builder-profile-fixture.cjs');
const { harness, ACCOUNT_A, ACCOUNT_B } = require('./studioWriterReloadHarness.cjs');
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const plain = value => JSON.parse(JSON.stringify(value));

test('profile validation preserves complete v2 data including disabled mobile overrides', () => {
  for (const enabled of [true, false]) {
    const profile = builderProfile();
    profile.pageLayout.enabled = enabled;
    const expected = plain(profile.pageLayout);
    const clean = validateProfile(profile);
    assert.deepEqual(plain(clean.pageLayout), expected);
    assert.deepEqual(plain(validateProfile(clean).pageLayout), expected);
    assert.deepEqual(plain(profile.pageLayout), expected, 'validation does not mutate input');
  }
});

test('invalid/future v2 data fails closed instead of dropping canvas or individual placements', () => {
  const mutations = [
    profile => { profile.pageLayout.version = 3; },
    profile => { profile.pageLayout.version = 1; },
    profile => { delete profile.pageLayout.version; },
    profile => { profile.pageLayout.canvas.sections[0].elements[0].mobile.widthPercent = 101; },
    profile => { profile.pageLayout.canvas.sections[0].elements[0].blockId = 'missing'; },
    profile => { profile.pageLayout.canvas.sections[0].sectionId = 'missing'; },
    profile => { profile.pageLayout.canvas.sections[0].elements.push(profile.pageLayout.canvas.sections[0].elements[0]); },
  ];
  for (const mutate of mutations) {
    const profile = builderProfile();
    mutate(profile);
    assert.throws(() => validateProfile(profile), /layout|content/i);
  }
});

test('v2 browser drafts isolate identical handles across accounts and preserve saved data on rejection', () => {
  const values = new Map();
  const globals = { window: {}, localStorage: { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value) } };
  const drafts = loadTs('src/lib/profileDraftStorage.ts', { __globals: globals });
  const { getLocalProfile } = loadTs('src/lib/localProfile.ts', { __globals: globals });
  const first = builderProfile();
  const second = { ...builderProfile(), id: 'account-b-profile', bio: 'Private account B' };
  second.pageLayout.canvas.sections[0].elements[0].desktop.yPx = 900;
  assert.equal(drafts.saveProfile(first, ACCOUNT_A).success, true);
  assert.equal(drafts.saveProfile(second, ACCOUNT_B).success, true);
  assert.deepEqual(plain(getLocalProfile(first.username, ACCOUNT_A).pageLayout), plain(first.pageLayout));
  assert.deepEqual(plain(getLocalProfile(first.username, ACCOUNT_B).pageLayout), plain(second.pageLayout));
  assert.equal(getLocalProfile(first.username, 'legacy'), null);
  assert.equal(getLocalProfile(first.username, null), null);
  const before = [...values];
  const invalid = structuredClone(first);
  invalid.pageLayout.version = 3;
  assert.equal(drafts.saveProfile(invalid, ACCOUNT_A).success, false);
  assert.deepEqual([...values], before, 'failed validation preserves every account record and active handle');
  assert.equal(drafts.saveProfile(first, null).success, false);
  assert.deepEqual([...values], before, 'unverified identity cannot write another account recovery');
});

test('writer reload handoff preserves v2 data once and another account cannot consume it', async () => {
  const view = harness();
  const profile = builderProfile(view.profile);
  view.runtime.latest.current = profile;
  view.runtime.state.profile = profile;
  view.actions.reloadPage();
  assert.equal(view.reloads, 1);
  view.setScope(ACCOUNT_B);
  await assert.rejects(view.open(ACCOUNT_A), /account changed/i);
  const other = await view.open(ACCOUNT_B);
  assert.equal(other.state.profile.pageLayout, undefined);
  assert.equal(view.session.size, 1);
  view.setScope(ACCOUNT_A);
  const recovered = await view.open();
  assert.deepEqual(plain(recovered.state.profile.pageLayout), plain(profile.pageLayout));
  view.accept(recovered);
  assert.equal(view.session.size, 0);
  assert.equal((await view.open()).state.profile.pageLayout, undefined, 'ordinary blank creation stays blank');
});

test('failed reload marker retains durable v2 recovery without reloading or stripping geometry', () => {
  const view = harness({ markerFailure: true });
  const profile = builderProfile(view.profile);
  view.runtime.latest.current = profile;
  view.runtime.state.profile = profile;
  view.actions.reloadPage();
  assert.equal(view.reloads, 0);
  assert.equal(view.local.size, 1);
  assert.deepEqual(plain(view.runtime.latest.current.pageLayout), plain(profile.pageLayout));
  const raw = [...view.local.values()][0];
  assert.ok(raw.includes('xPercent'), 'durable recovery contains geometry after marker failure');
  assert.match(view.runtime.state.notice, /Session storage unavailable/);
});
