const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const profile = { id: '11111111-1111-4111-8111-111111111111', username: 'newhandle' };

function load(findStoredProfile) {
  const recorded = [];
  const mocks = { './profiles': { findStoredProfile }, './funnel': { recordFunnel: (...args) => { recorded.push(args); } } };
  return { ...loadTs('src/lib/server/publishFunnel.ts', mocks), recorded };
}

test('only a save that publishes a page that was not published counts', () => {
  const { countFirstPublish, recorded } = load(async () => ({ kind: 'none' }));
  assert.equal(countFirstPublish(true, false, true), true);
  assert.deepEqual(JSON.parse(JSON.stringify(recorded)), [['published']]);
  assert.equal(countFirstPublish(false, false, true), false, 'a draft save is not a publish');
  assert.equal(countFirstPublish(true, true, true), false, 'a republish is not a new page');
  assert.equal(countFirstPublish(true, false, false), false, 'a publish that did not take is not counted');
  assert.equal(recorded.length, 1);
});

test('wasAlreadyPublished reads the stored state and treats doubt as published', async () => {
  const stored = (published) => async () => ({ kind: 'readable', editor: { published } });
  assert.equal(await load(async () => ({ kind: 'none' })).wasAlreadyPublished(profile, 'o', undefined), false);
  assert.equal(await load(stored(false)).wasAlreadyPublished(profile, 'o', undefined), false);
  assert.equal(await load(stored(true)).wasAlreadyPublished(profile, 'o', 'oldhandle'), true);
  assert.equal(await load(async () => ({ kind: 'unreadable' })).wasAlreadyPublished(profile, 'o', undefined), true);
  assert.equal(await load(async () => { throw new Error('db down'); }).wasAlreadyPublished(profile, 'o', undefined), true);
});

test('the source handle is offered as a lookup hint ahead of the new one', async () => {
  let seen;
  await load(async (...args) => { seen = args; return { kind: 'none' }; }).wasAlreadyPublished(profile, 'o', 'oldhandle');
  assert.deepEqual(JSON.parse(JSON.stringify(seen)), [profile.id, 'o', ['oldhandle', 'newhandle']]);
});
