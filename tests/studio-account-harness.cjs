const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

function studioHarness(initialScope, initialProfiles = new Map()) {
  let scope = initialScope;
  let scopeFailure;
  let remoteFailure;
  let identityWait;
  let saves = 0;
  let lastSaveOptions;
  const states = [], refs = [], effects = [];
  const values = new Map(initialProfiles), reads = [], listeners = new Map(), timers = new Map();
  let stateIndex, refIndex, effectIndex, timerIndex = 0;
  const account = loadTs('src/lib/studio/accountScope.ts');
  const profileApi = loadTs('src/lib/profileApi.ts');
  const accounts = { ...account, resolveRecoveryScope: async () => {
    if (identityWait) await identityWait;
    if (scopeFailure) throw scopeFailure;
    return scope;
  } };
  const api = { ...profileApi, loadEditorProfile: async () => {
    if (remoteFailure) throw remoteFailure;
    return { profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: scope };
  }, saveRemoteProfile: async (profile, options) => {
    saves++;
    lastSaveOptions = options;
    return { profile, revision: 1, published: false, isPublishedVersion: false, canEdit: true, recoveryScope: scope };
  } };
  const react = {
    useState: initial => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = initial;
      return [states[index], update => { states[index] = typeof update === 'function' ? update(states[index]) : update; }];
    },
    useRef: initial => { const index = refIndex++; return refs[index] ||= { current: initial }; },
    useCallback: callback => callback,
    useEffect: (callback, dependencies) => {
      const index = effectIndex++, previous = effects[index];
      if (previous && dependencies.every((value, i) => Object.is(value, previous.dependencies[i]))) return;
      previous?.cleanup?.();
      effects[index] = { dependencies, cleanup: callback() };
    },
  };
  const storage = { getItem: key => { reads.push(key); return values.get(key) ?? null; },
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const window = {
    addEventListener: (name, listener) => listeners.set(name, listener), removeEventListener: name => listeners.delete(name),
    setTimeout: callback => { const key = ++timerIndex; timers.set(key, callback); return key; }, clearTimeout: key => timers.delete(key),
  };
  const { useStudioProfile } = loadTs('src/components/studio/useStudioProfile.ts', {
    react, '@/lib/studio/accountScope': accounts, './accountScope': accounts,
    '@/lib/profileApi': api, '../profileApi': api,
    __globals: { window, localStorage: storage, sessionStorage: storage, crypto, structuredClone },
  });
  const render = () => { stateIndex = refIndex = effectIndex = 0; return useStudioProfile('shared-handle'); };
  const settle = async () => {
    let current;
    for (let step = 0; step < 5; step++) { current = render(); await new Promise(setImmediate); }
    return current;
  };
  return { render, settle, values, reads, get saves() { return saves; }, get lastSaveOptions() { return lastSaveOptions; }, api: profileApi,
    identity: value => { scope = value; scopeFailure = undefined; }, failIdentity: error => { scopeFailure = error; },
    pauseIdentity: () => { let resume; identityWait = new Promise(resolve => { resume = resolve; }); return () => { identityWait = undefined; resume(); }; },
    failRemote: error => { remoteFailure = error; }, focus: () => listeners.get('focus')?.(),
    flushRecovery: () => { for (const callback of timers.values()) callback(); timers.clear(); },
  };
}

module.exports = { studioHarness };
