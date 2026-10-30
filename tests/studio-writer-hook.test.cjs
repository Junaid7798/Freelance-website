const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const ACCOUNT = 'account:11111111-1111-4111-8111-111111111111';

function hookHarness(deferred = false) {
  const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
  const api = loadTs('src/lib/profileApi.ts');
  const states = [], refs = [], effects = [], recoveries = [];
  const profile = { id: 'writer', username: 'writer', bio: 'Initial' };
  let stateIndex, refIndex, effectIndex, requests = 0, rejectSave;
  const react = {
    useState: initial => { const index = stateIndex++; if (!(index in states)) states[index] = initial;
      return [states[index], update => { states[index] = typeof update === 'function' ? update(states[index]) : update; }]; },
    useRef: initial => refs[refIndex++] ||= { current: initial },
    useCallback: callback => callback,
    useEffect: (callback, dependencies) => {
      const index = effectIndex++, previous = effects[index];
      if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
      previous?.cleanup?.(); effects[index] = { dependencies, cleanup: callback() };
    },
  };
  const mocks = {
    react,
    '@/lib/studio/openDraft': { openStudioDraft: async () => ({ key: 'writer', state: { ...INITIAL_EDITOR, profile, recoveryScope: ACCOUNT } }) },
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => ACCOUNT, assertRecoveryScope() {}, RecoveryIdentityError: class extends Error {} },
    '@/lib/profileApi': { ...api, saveRemoteProfile: async () => {
      requests++;
      if (deferred) return new Promise((_resolve, reject) => { rejectSave = reject; });
      throw new api.ProfileApiError('Reload this page.', 426);
    } },
    '@/lib/profileDraftStorage': { getActiveUsername: () => 'writer' },
    '@/lib/studio/recovery': { writeRecovery: (...args) => recoveries.push(args), clearRecovery() {} },
    __globals: { crypto, structuredClone, window: { setTimeout: callback => callback(), clearTimeout() {}, addEventListener() {}, removeEventListener() {} } },
  };
  const { useStudioProfile } = loadTs('src/components/studio/useStudioProfile.ts', mocks);
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('writer'); };
  const settle = async () => { let studio; for (let i = 0; i < 4; i++) { studio = render(); await new Promise(setImmediate); } return studio; };
  return { settle, recoveries, reject: () => rejectSave(new api.ProfileApiError('Reload this page.', 426)), get requests() { return requests; } };
}

test('editing, reopening and starting another draft cannot clear the reload-required latch', async () => {
  const view = hookHarness();
  let studio = await view.settle();
  studio.update({ ...studio.state.profile, bio: 'Before rejection' });
  studio = await view.settle();
  await studio.save(false);
  studio = await view.settle();
  assert.equal(studio.state.reloadRequired, true);
  studio.update({ ...studio.state.profile, bio: 'After rejection' });
  studio = await view.settle();
  assert.equal(studio.state.reloadRequired, true);
  assert.equal(view.recoveries.at(-1)[1].profile.bio, 'After rejection');
  assert.equal(view.recoveries.at(-1)[2], ACCOUNT);
  studio.reload();
  studio = await view.settle();
  assert.equal(studio.state.reloadRequired, true);
  assert.equal(await studio.save(false), false);
  studio.createNew(undefined, 'new-writer');
  studio = await view.settle();
  assert.equal(studio.state.reloadRequired, true);
  assert.equal(await studio.save(true), false);
  assert.equal(view.requests, 1);
});

test('starting a new draft during a rejected save retains that draft and cancels its queued save', async () => {
  const view = hookHarness(true);
  let studio = await view.settle();
  const first = studio.save(false);
  await new Promise(setImmediate);
  studio.createNew(undefined, 'new-writer');
  studio = await view.settle();
  const newProfileId = studio.state.profile.id;
  await studio.save(false);
  view.reject();
  await first;
  studio = await view.settle();
  assert.equal(studio.state.reloadRequired, true);
  assert.equal(studio.state.profile.id, newProfileId);
  assert.equal(studio.state.profile.username, 'new-writer');
  assert.equal(studio.state.recoveryScope, ACCOUNT);
  assert.equal(await studio.save(true), false);
  assert.equal(view.requests, 1);
});
