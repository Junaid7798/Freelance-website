const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

function hookRenderer(file, name, mocks = {}, args = []) {
  const state = [];
  let index = 0;
  let mounted = true;
  const react = {
    useState: (initial) => {
      const key = index++;
      if (!(key in state)) state[key] = initial;
      return [state[key], (value) => { if (mounted) state[key] = typeof value === 'function' ? value(state[key]) : value; }];
    },
  };
  const hook = loadTs(file, { ...mocks, react })[name];
  const render = () => { index = 0; return hook(...args); };
  render.unmount = () => { mounted = false; };
  return render;
}

test('Linktree import rejects invalid URLs before network', async () => {
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: () => ({ success: true }) },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => { throw new Error('fetch should not run'); } },
  });
  await render().importProfile('https://evil.test/alice');
  assert.match(render().error, /valid linktr\.ee/);
  assert.equal(render().claimedProfile, null);
});

test('Linktree import surfaces network failures', async () => {
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: () => ({ success: true }) },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => { throw new Error('offline'); } },
  });
  await render().importProfile('linktr.ee/alice');
  assert.match(render().error, /offline|connection|failed/i);
  assert.equal(render().loading, false);
});

test('Linktree import succeeds for valid handles', async () => {
  const profile = { ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, blocks: [] };
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: () => ({ success: true }) },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: { fetch: async () => Response.json({ success: true, profile }) },
  });
  await render().importProfile('https://linktr.ee/alice');
  assert.equal(render().claimedProfile?.username, profile.username);
  assert.equal(render().error, '');
});

test('Linktree import maps abort/timeouts to retryable errors', async () => {
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => 'legacy' },
    '@/lib/storage': { saveProfile: () => ({ success: true }) },
    '@/lib/studio/starterHandoff': { markStarterDraft() {} },
    __globals: {
      fetch: async (_url, init) => {
        init?.signal?.throwIfAborted?.();
        const error = new Error('Aborted');
        error.name = 'TimeoutError';
        throw error;
      },
    },
  });
  await render().importProfile('linktr.ee/alice');
  assert.match(render().error, /too long|try again/i);
  assert.equal(render().loading, false);
});

test('Linktree import works signed out and hands the draft to sign-in', async () => {
  const profile = { ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, blocks: [] };
  const marked = [];
  const imported = [];
  let saves = 0;
  const render = hookRenderer('src/components/importer/useLinktreeImport.ts', 'useLinktreeImport', {
    '@/lib/studio/accountScope': { resolveRecoveryScope: async () => { throw new Error('Sign in to open your account drafts.'); } },
    '@/lib/storage': { saveProfile: () => { saves += 1; return { success: true }; } },
    '@/lib/studio/starterHandoff': { markStarterDraft: (value) => { marked.push(value); } },
    __globals: { fetch: async () => Response.json({ success: true, profile }) },
  }, [(value) => imported.push(value)]);
  await render().importProfile('https://linktr.ee/alice');
  assert.equal(render().error, '');
  assert.equal(render().claimedProfile?.username, profile.username);
  assert.equal(marked.length, 1);
  assert.equal(imported.length, 1);
  assert.equal(saves, 0);
});
