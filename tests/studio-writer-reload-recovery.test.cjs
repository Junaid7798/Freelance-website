const test = require('node:test');
const assert = require('node:assert/strict');
const { harness, ACCOUNT_A, ACCOUNT_B } = require('./studioWriterReloadHarness.cjs');

test('Reload page restores the exact scoped fresh draft once after server identity verification', async () => {
  const view = harness();
  view.actions.reloadPage();
  assert.equal(view.reloads, 1, view.runtime.state.notice);
  assert.equal(view.session.size, 1);
  const opened = await view.open();
  assert.equal(opened.key, 'new');
  assert.equal(opened.state.profile.id, view.profile.id);
  assert.equal(opened.state.profile.bio, view.profile.bio);
  assert.equal(opened.state.profile.archetypeId, 'editorial', 'URL layout must not overwrite recovered work');
  assert.equal(opened.state.revision, 0);
  assert.equal(opened.state.recoveryScope, ACCOUNT_A);
  view.accept(opened);
  assert.equal(view.session.size, 0, 'handoff is consumed once');
  const next = await view.open();
  assert.notEqual(next.state.profile.id, view.profile.id, 'ordinary blank opens stay blank');
  assert.equal(next.state.profile.bio, '');
});

test('a discarded deferred open leaves recovery available for the accepted newer open', async () => {
  const view = harness({ deferredOpens: true });
  view.actions.reloadPage();
  const discarded = view.open();
  const accepted = view.open();
  view.resolveOpen(0);
  assert.equal((await discarded).state.profile.id, view.profile.id);
  assert.equal(view.session.size, 1, 'opening does not acknowledge a discarded generation');
  view.resolveOpen(1);
  const opened = await accepted;
  assert.equal(opened.state.profile.bio, view.profile.bio);
  view.accept(opened);
  assert.equal(view.session.size, 0);
});

test('acknowledging an older open never deletes a newer handoff', async () => {
  const view = harness();
  view.actions.reloadPage();
  const older = await view.open();
  view.runtime.latest.current = { ...view.profile, bio: 'Newer handoff' };
  view.actions.reloadPage();
  view.accept(older);
  assert.equal(view.session.size, 1);
  assert.equal((await view.open()).state.profile.bio, 'Newer handoff');
});

test('another account and unverified identities cannot consume the original account handoff', async () => {
  const view = harness();
  view.actions.reloadPage();
  view.setScope(ACCOUNT_B);
  await assert.rejects(view.open(ACCOUNT_A), /account changed/i);
  assert.equal(view.session.size, 1);
  const other = await view.open(ACCOUNT_B);
  assert.equal(other.state.profile.bio, '');
  assert.equal(view.session.size, 1);
  view.setScope(ACCOUNT_A);
  assert.equal((await view.open()).state.profile.bio, view.profile.bio);
});

test('missing, expired or mismatched markers never silently recover an unrelated fresh draft', async () => {
  for (const mode of ['missing', 'expired', 'profile', 'key']) {
    const view = harness();
    view.actions.reloadPage();
    if (mode === 'missing') view.session.clear();
    if (mode === 'expired') view.expire();
    if (mode === 'profile' || mode === 'key') {
      const [key, value] = [...view.session][0];
      const marker = JSON.parse(value);
      view.session.set(key, JSON.stringify({ ...marker, [mode === 'profile' ? 'profileId' : 'key']: 'unrelated' }));
    }
    const opened = await view.open();
    assert.equal(opened.state.profile.bio, '', mode);
    assert.notEqual(opened.state.profile.id, view.profile.id, mode);
  }
});

test('marker write failures prevent automatic reload after retaining the scoped recovery', () => {
  const view = harness({ markerFailure: true });
  view.actions.reloadPage();
  assert.equal(view.reloads, 0);
  assert.equal(view.local.size, 1, 'durable recovery still exists');
  assert.equal(view.runtime.state.profile.id, view.profile.id);
  assert.match(view.runtime.state.notice, /Session storage unavailable/);
});

test('a handoff keeps its original revision when the saved server record has advanced', async () => {
  const view = harness();
  view.runtime.recoveryKey.current = 'writer';
  view.runtime.revisionRef.current = 3;
  view.actions.reloadPage();
  view.setRevision(4);
  const opened = await view.open(ACCOUNT_A, { requestedHandle: 'writer', fresh: false });
  assert.equal(opened.state.profile.id, view.profile.id);
  assert.equal(opened.state.profile.bio, view.profile.bio);
  assert.equal(opened.state.revision, 3);
  assert.equal(opened.state.saveConflict, true);
});

test('denied optional marker reads do not block ordinary fresh or saved server opens', async () => {
  for (const fresh of [true, false]) {
    const view = harness({ markerReadFailure: true });
    view.setServerProfile(view.profile);
    const opened = await view.open(ACCOUNT_A, { requestedHandle: 'writer', fresh });
    assert.equal(opened.state.error, '');
    assert.equal(opened.state.canEdit, true);
    if (fresh) assert.equal(opened.state.profile.bio, '');
    else assert.equal(opened.state.profile.id, view.profile.id);
  }
});
