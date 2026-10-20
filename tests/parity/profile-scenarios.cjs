const assert = require('node:assert/strict');

async function runProfileParityScenarios(ctx) {
  const { profiles, subscribers, ownerA, ownerB, draft, fixture, HttpError } = ctx;
  let saved = await profiles.saveEditorProfile(draft, ownerA, false, 0);
  assert.equal(saved.revision, 1);
  assert.equal(saved.profile.planStatus, 'free');
  assert.equal(await profiles.getPublishedProfile(draft.username), null);
  assert.equal((await profiles.listPublishedHandles(50)).some((row) => row.username === draft.username), false);

  await assert.rejects(profiles.saveEditorProfile(draft, ownerB, true, 1), (error) => error.status === 403);
  await assert.rejects(profiles.saveEditorProfile({ ...draft, id: 'other-profile-id' }, ownerA, true, 1), (error) => error.status === 409);
  await assert.rejects(profiles.saveEditorProfile(draft, ownerA, true, 0), (error) => error.status === 409);

  saved = await profiles.saveEditorProfile(draft, ownerA, true, 1);
  assert.equal(saved.isPublishedVersion, true);
  assert.equal((await profiles.getPublishedProfile(draft.username))?.username, draft.username);
  assert.equal((await profiles.listPublishedHandles(50)).some((row) => row.username === draft.username), true);
  assert.equal(await profiles.isUsernameAvailable(draft.username, ownerB, 'other-profile-id'), false);
  assert.equal(await profiles.isUsernameAvailable(draft.username, ownerA, saved.profile.id), true);

  await subscribers.captureSubscriber(draft.username, 'visitor@example.com');
  await assert.rejects(subscribers.readSubscribers(draft.username, ownerB), (error) => error.status === 403);
  saved = await profiles.saveEditorProfile({ ...saved.profile, displayName: 'Private draft title' }, ownerA, false, saved.revision);
  assert.equal((await profiles.getPublishedProfile(draft.username)).displayName, fixture.displayName);
  assert.equal((await profiles.getEditorProfile(draft.username, ownerA)).profile.displayName, 'Private draft title');
  assert.equal((await profiles.getEditorProfile(draft.username, ownerB)).profile.displayName, fixture.displayName);

  saved = await profiles.saveEditorProfile({ ...saved.profile, username: 'parity-renamed' }, ownerA, false, saved.revision);
  assert.equal(await profiles.getPublishedProfile(draft.username), null);
  assert.equal((await profiles.getPublishedProfile('parity-renamed')).username, 'parity-renamed');
  const leads = await subscribers.readSubscribers('parity-renamed', ownerA);
  assert.equal(leads.length, 1);
  assert.equal(leads[0].email, 'visitor@example.com');

  await assert.rejects(profiles.getEditorProfile('bad handle', ownerA), (error) => error.status === 400);
  assert.equal(await profiles.getPublishedProfile('__proto__'), null);
  if (HttpError) assert.ok(HttpError);
}

module.exports = { runProfileParityScenarios };
