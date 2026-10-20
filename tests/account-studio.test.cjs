const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHarness } = require('./studio-account-harness.cjs');

const ACCOUNT_A = 'account:11111111-1111-4111-8111-111111111111';
const ACCOUNT_B = 'account:22222222-2222-4222-8222-222222222222';
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });
const profile = name => ({ ...createBlankProfile('shared-handle'), displayName: name });
const cache = (scope, draft) => [`flought_profiles:${scope}`, JSON.stringify({ 'shared-handle': draft })];

test('Studio verifies identity before any cache read and never opens legacy or another account drafts', async () => {
  const first = profile('Account A secret'), second = profile('Account B draft');
  const view = studioHarness(ACCOUNT_B, new Map([cache(ACCOUNT_A, first), cache(ACCOUNT_B, second),
    ['flought_profiles', JSON.stringify({ 'shared-handle': profile('Legacy private draft') })]]));
  view.failIdentity(new Error('Sign in again.'));
  let studio = await view.settle();
  assert.equal(view.reads.length, 0);
  assert.equal(studio.state.recoveryScope, null);
  assert.equal(studio.state.canEdit, false);
  assert.equal(studio.state.profile.displayName, '');
  view.identity(ACCOUNT_B);
  studio.reload();
  studio = await view.settle();
  assert.equal(studio.state.profile.displayName, 'Account B draft');
  assert.equal(studio.state.recoveryScope, ACCOUNT_B);
  assert.equal(view.reads.some(key => key === 'flought_profiles' || key.includes(ACCOUNT_A)), false);
});

test('expired identity blocks writes and keeps dirty memory available only after the same account verifies', async () => {
  const original = profile('Account A draft');
  const view = studioHarness(ACCOUNT_A, new Map([cache(ACCOUNT_A, original)]));
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Still editing, keep this.' });
  studio = await view.settle();
  const resumeIdentity = view.pauseIdentity();
  const saving = studio.save(false);
  await view.settle();
  view.failIdentity(new Error('Session expired.'));
  resumeIdentity();
  await saving;
  studio = await view.settle();
  assert.equal(view.saves, 0);
  assert.equal(studio.state.canEdit, false);
  assert.equal(studio.state.profile.bio, 'Still editing, keep this.');
  view.flushRecovery();
  assert.match(view.values.get(`flought_studio_draft:shared-handle:${ACCOUNT_A}`), /Still editing, keep this/);
  view.identity(ACCOUNT_B);
  studio.reload();
  studio = await view.settle();
  assert.equal(studio.state.profile.bio, '');
  view.identity(ACCOUNT_A);
  view.focus();
  studio = await view.settle();
  assert.equal(studio.state.profile.bio, 'Still editing, keep this.');
  assert.equal(studio.state.recoveryScope, ACCOUNT_A);
});

test('account-mode profile network failures do not reveal cached content', async () => {
  const view = studioHarness(ACCOUNT_A, new Map([cache(ACCOUNT_A, profile('Offline private draft'))]));
  view.failRemote(new Error('Connection unavailable.'));
  const studio = await view.settle();
  assert.equal(studio.state.profile.displayName, '');
  assert.equal(studio.state.recoveryScope, null);
  assert.equal(view.reads.length, 0);
  assert.match(studio.state.error, /Connection unavailable/);
});

test('Studio sends the verified account scope on each save and keeps account recovery separate', async () => {
  const view = studioHarness(ACCOUNT_A, new Map([cache(ACCOUNT_A, profile('Account A draft'))]));
  const studio = await view.settle();
  await studio.save(false);
  const saved = await view.settle();
  assert.equal(view.lastSaveOptions.expectedRecoveryScope, ACCOUNT_A);
  assert.equal(saved.state.recoveryScope, ACCOUNT_A);
  assert.equal(saved.state.status, 'Draft saved');
  assert.equal(view.values.has('flought_profiles'), false);
});
