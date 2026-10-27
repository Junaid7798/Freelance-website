const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { harness, ACCOUNT_A } = require('./studioWriterReloadHarness.cjs');

function hook(view, fresh = false) {
  const states = [], refs = [], effects = [];
  let stateIndex, refIndex, effectIndex;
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
  view.mocks.react = react;
  view.mocks['@/lib/studio/accountScope'] = { ...loadTs('src/lib/studio/accountScope.ts'), resolveRecoveryScope: async () => ACCOUNT_A };
  Object.assign(view.globals.window, { setTimeout: callback => callback(), clearTimeout() {}, addEventListener() {}, removeEventListener() {} });
  const { useStudioProfile } = loadTs('src/components/studio/useStudioProfile.ts', view.mocks, view.cache);
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('writer', undefined, fresh); };
  const settle = async () => { let studio; for (let i = 0; i < 4; i++) { studio = render(); await new Promise(setImmediate); } return studio; };
  return { render, settle };
}

test('the accepted hook open acknowledges fresh recovery and retains its unsaved profile', async () => {
  const view = harness();
  view.actions.reloadPage();
  const studio = await hook(view, true).settle();
  assert.equal(studio.state.profile.id, view.profile.id);
  assert.equal(studio.state.profile.bio, view.profile.bio);
  assert.equal(view.session.size, 0);
});

test('the hook preserves advanced-server conflicts from the recovered original revision', async () => {
  const view = harness();
  view.runtime.recoveryKey.current = 'writer';
  view.runtime.revisionRef.current = 3;
  view.actions.reloadPage();
  view.setRevision(4);
  const studio = await hook(view).settle();
  assert.equal(studio.state.profile.id, view.profile.id);
  assert.equal(studio.state.revision, 3);
  assert.equal(studio.state.saveConflict, true);
  assert.match(studio.state.error, /changed in another tab/);
  assert.equal(view.session.size, 0);
});

test('a canceled hook open cannot acknowledge the handoff before the next generation accepts it', async () => {
  const view = harness({ deferredOpens: true });
  view.actions.reloadPage();
  const hooks = hook(view, true);
  let studio = await hooks.settle();
  studio.reload();
  await hooks.settle();
  view.resolveOpen(0);
  await hooks.settle();
  assert.equal(view.session.size, 1);
  view.resolveOpen(1);
  studio = await hooks.settle();
  assert.equal(studio.state.profile.id, view.profile.id);
  assert.equal(studio.state.profile.bio, view.profile.bio);
  assert.equal(view.session.size, 0);
});
