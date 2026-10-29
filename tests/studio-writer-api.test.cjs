const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const MESSAGE = 'Flought Studio was updated. Reload this page to keep your changes safe.';

function routeHarness(backend, minimum) {
  const calls = { validation: 0, owner: 0, writes: 0 };
  const api = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/validation/profile': { validateProfile: value => { calls.validation++; return value; } },
    '@/lib/auth/identity': { requestOwner: async () => { calls.owner++; return 'legacy-owner'; } },
    '@/lib/server/config': { dataBackend: () => backend, assertWritesEnabled() {} },
    '@/lib/server/profiles': { getEditorProfile: async () => ({ profile: null, canEdit: true }), saveEditorProfile: async (profile, _owner, published) => {
      calls.writes++; return { profile, published, revision: 1, canEdit: true };
    } },
    __globals: { process: { env: minimum === undefined ? {} : { MIN_WRITER_VERSION: minimum } } },
  });
  const post = (writer, publish = false, body) => api.POST(new Request('https://flought.test/api/profiles', {
    method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', ...(writer === null ? {} : { 'X-Flought-Writer': writer }) },
    body: body ?? JSON.stringify({ profile: { username: 'writer' }, revision: 0, publish, expectedRecoveryScope: 'legacy' }),
  }));
  return { calls, post };
}

test('writer gate rejects old, absent and malformed versions before validation or either backend', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    const view = routeHarness(backend, '1');
    for (const writer of [null, '0', '-1', '1.0', '1e0', '+1', '01', '1garbage', '9007199254740992']) {
      for (const publish of [false, true]) {
        const response = await view.post(writer, publish, '{bad json');
        assert.equal(response.status, 426, `${backend}/${writer}/${publish}`);
        assert.match(response.headers.get('cache-control'), /no-store/);
        const data = await response.json();
        assert.equal(data.code, 'studio_reload_required');
        assert.equal(data.message, MESSAGE);
        assert.equal(data.error, MESSAGE, 'old clients read error');
      }
    }
    assert.deepEqual(view.calls, { validation: 0, owner: 0, writes: 0 });
  }
});

test('default minimum permits version zero and compatible future writers reach the repository', async () => {
  for (const [minimum, writer] of [[undefined, null], ['0', '0'], ['1', '1'], ['1', '2'], ['2', '2'], ['1', '9007199254740991']]) {
    const view = routeHarness('sqlite', minimum);
    assert.equal((await view.post(writer)).status, 200);
    assert.equal(view.calls.writes, 1);
  }
});

test('a version two rollout rejects prior writers before validation and mutation on both backends', async () => {
  for (const backend of ['sqlite', 'supabase']) {
    const view = routeHarness(backend, '2');
    for (const writer of [null, '0', '1']) {
      for (const publish of [false, true]) assert.equal((await view.post(writer, publish)).status, 426);
    }
    assert.deepEqual(view.calls, { validation: 0, owner: 0, writes: 0 });
  }
});

test('invalid configured minimum fails closed before any profile work', async () => {
  for (const minimum of ['', '-1', '01', '1.5', '1e0', 'wat', '9007199254740992']) {
    const view = routeHarness('sqlite', minimum);
    const response = await view.post('1', false, '{bad json');
    assert.equal(response.status, 503);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.deepEqual(view.calls, { validation: 0, owner: 0, writes: 0 });
  }
});

test('draft and publish requests send the current writer header and parse reload errors', async () => {
  const seen = [];
  const api = loadTs('src/lib/profileApi.ts', { __globals: { fetch: async (_url, options) => {
    seen.push(options);
    return Response.json({ code: 'studio_reload_required', message: MESSAGE, error: MESSAGE }, { status: 426 });
  } } });
  for (const publish of [false, true]) {
    await assert.rejects(api.saveRemoteProfile({}, { publish, revision: 0 }), error => {
      assert.equal(error.status, 426);
      assert.equal(error.code, 'studio_reload_required');
      assert.equal(error.message, MESSAGE);
      return true;
    });
  }
  for (const options of seen) assert.equal(options.headers['X-Flought-Writer'], '2');
});
