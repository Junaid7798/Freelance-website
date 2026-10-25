const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawnSync, execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const script = path.resolve(__dirname, '..', 'scripts', 'backup-storage.mjs');
const load = () => import(pathToFileURL(script).href);
const KEY = 'sb_secret_TOPSECRETVALUE';
const noSleep = { attempts: 3, delay: 0, sleep: async () => {} };
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'flought-storage-'));
const file = (name, size, etag = 'e1', updated = '2026-10-01T00:00:00Z') => ({ name, id: `id-${name}`, updated_at: updated, metadata: { size, eTag: etag } });
const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, arrayBuffer: async () => Buffer.from(body) });

// A fake storage: a listing keyed by prefix and file contents keyed by "bucket/name".
function fakeStorage(listing, contents) {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init });
    const { pathname } = new URL(url);
    if (init.method === 'POST') {
      const { prefix, limit, offset } = JSON.parse(init.body);
      return reply((listing[prefix] || []).slice(offset, offset + limit));
    }
    const key = decodeURIComponent(pathname.replace('/storage/v1/object/', ''));
    return key in contents ? reply(contents[key]) : reply('', 404);
  };
  return { fetchFn, calls };
}

const config = (dir, fetchFn) => ({ url: 'https://example.invalid', key: KEY, dir, fetchFn, retry: noSleep });

test('object names that could leave the backup folder are refused', async () => {
  const { safeTarget } = await load();
  const root = path.resolve('backup-root');
  assert.equal(safeTarget(root, 'profile-media', 'assets/abc'), path.join(root, 'profile-media', 'assets', 'abc'));
  for (const bad of ['../x', 'assets/../../x', '/etc/passwd', 'a\\..\\b', 'a//b', './a', 'C:/x', 'a\0b', '', '..', 'a/..'])
    assert.equal(safeTarget(root, 'profile-media', bad), null, JSON.stringify(bad));
  assert.equal(safeTarget(root, '../evil', 'a'), null);
  assert.equal(safeTarget(root, 'profile-media', undefined), null);
});

test('the key is redacted from text and never appears in a failed download message', async () => {
  const { redact, backupBucket } = await load();
  assert.equal(redact(`oops ${KEY} and ${KEY}`, KEY), 'oops [key] and [key]');
  assert.equal(redact('plain', ''), 'plain');
  const dir = tempDir();
  try {
    const fetchFn = async (url, init) => {
      if (init.method === 'POST') return reply([file('a', 1)]);
      throw new Error(`socket closed for ${KEY}`);
    };
    const result = await backupBucket(config(dir, fetchFn), 'profile-media', { files: {} });
    assert.equal(result.failed.length, 1);
    assert.doesNotMatch(result.failed[0], /TOPSECRET/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a rerun downloads only new or changed objects and never deletes local files', async () => {
  const { backupAll, readManifest } = await load();
  const dir = tempDir();
  try {
    const listing = { '': [file('one', 3), { name: 'assets', id: null }], assets: [file('two', 3)] };
    const contents = { 'profile-media/one': 'abc', 'profile-media/assets/two': 'xyz' };
    const first = fakeStorage(listing, contents);
    const result = await backupAll(config(dir, first.fetchFn));
    assert.equal(result.downloaded, 2);
    assert.equal(fs.readFileSync(path.join(dir, 'profile-media', 'assets', 'two'), 'utf8'), 'xyz');
    const manifest = readManifest(path.join(dir, 'manifest.json'));
    assert.deepEqual(manifest.files['profile-media/one'], { size: 3, updated_at: '2026-10-01T00:00:00Z', etag: 'e1' });

    const second = fakeStorage(listing, contents);
    const again = await backupAll(config(dir, second.fetchFn));
    assert.equal(again.downloaded, 0);
    assert.equal(again.unchanged, 2);
    assert.equal(second.calls.filter((call) => call.init.method === 'GET').length, 0);

    listing[''][0] = file('one', 4, 'e2', '2026-10-02T00:00:00Z');
    contents['profile-media/one'] = 'abcd';
    const third = await backupAll(config(dir, fakeStorage(listing, contents).fetchFn));
    assert.equal(third.downloaded, 1);
    assert.equal(fs.readFileSync(path.join(dir, 'profile-media', 'one'), 'utf8'), 'abcd');

    fs.rmSync(path.join(dir, 'profile-media', 'assets', 'two'));
    const fourth = await backupAll(config(dir, fakeStorage(listing, contents).fetchFn));
    assert.equal(fourth.downloaded, 1, 'a missing local copy is fetched again');

    const gone = await backupAll(config(dir, fakeStorage({ '': [] }, {}).fetchFn));
    assert.equal(gone.failed.length, 0);
    assert.ok(fs.existsSync(path.join(dir, 'profile-media', 'one')), 'removed remote objects keep their local copy');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('listing follows pages and unsafe names are skipped without being written', async () => {
  const { listObjects, backupBucket } = await load();
  const dir = tempDir();
  try {
    const rows = Array.from({ length: 5 }, (_, index) => file(`f${index}`, 1));
    const { fetchFn, calls } = fakeStorage({ '': rows }, {});
    assert.equal((await listObjects(config(dir, fetchFn), 'profile-media', '', 2)).length, 5);
    assert.equal(calls.length, 3);

    const evil = fakeStorage({ '': [file('..', 1), file('ok', 1)] }, { 'profile-media/ok': 'a' });
    const result = await backupBucket(config(dir, evil.fetchFn), 'profile-media', { files: {} });
    assert.deepEqual(result.skipped, ['..']);
    assert.equal(result.downloaded, 1);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['profile-media']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('transient errors are retried, permanent ones are not', async () => {
  const { withRetry } = await load();
  let calls = 0;
  const flaky = async () => { calls += 1; if (calls < 3) throw Object.assign(new Error('busy'), { status: 503 }); return 'ok'; };
  assert.equal(await withRetry(flaky, noSleep), 'ok');
  assert.equal(calls, 3);
  calls = 0;
  const denied = async () => { calls += 1; throw Object.assign(new Error('no'), { status: 401 }); };
  await assert.rejects(() => withRetry(denied, noSleep), /no/);
  assert.equal(calls, 1);
  calls = 0;
  const down = async () => { calls += 1; throw Object.assign(new Error('offline'), { status: 0 }); };
  await assert.rejects(() => withRetry(down, noSleep), /offline/);
  assert.equal(calls, 3);
});

test('the key goes in headers only, JWT keys also as bearer, and --check downloads nothing', async () => {
  const { checkSetup } = await load();
  const dir = tempDir();
  try {
    const { fetchFn, calls } = fakeStorage({ '': [file('a', 1)] }, {});
    await checkSetup(config(dir, fetchFn));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.method, 'POST');
    assert.equal(calls[0].init.headers.apikey, KEY);
    assert.equal(calls[0].init.headers.Authorization, undefined);
    assert.ok(!calls[0].url.includes(KEY));
    const jwt = fakeStorage({ '': [] }, {});
    await checkSetup({ ...config(dir, jwt.fetchFn), key: 'eyJabc' });
    assert.equal(jwt.calls[0].init.headers.Authorization, 'Bearer eyJabc');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('configuration needs both variables', async () => {
  const { readConfig, defaultBackupDir } = await load();
  assert.throws(() => readConfig({}), /NEXT_PUBLIC_SUPABASE_URL/);
  assert.throws(() => readConfig({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co' }), /SUPABASE_SECRET_KEY/);
  assert.throws(() => readConfig({ NEXT_PUBLIC_SUPABASE_URL: 'ftp://x', SUPABASE_SECRET_KEY: KEY }), /must look like/);
  assert.equal(readConfig({ NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_SECRET_KEY: KEY, FLOUGHT_BACKUP_DIR: path.resolve('d') }).url, 'https://x.supabase.co');
  assert.equal(defaultBackupDir({}, '/home/me'), path.join('/home/me', 'flought-backups', 'storage'));
});

test('the CLI exits non-zero without printing the key when storage refuses it, and reports success otherwise', async () => {
  const dir = tempDir();
  let status = 401;
  const server = http.createServer((req, res) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(status === 200 ? '[]' : `{"error":"${KEY}"}`); });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${server.address().port}`, SUPABASE_SECRET_KEY: KEY, FLOUGHT_BACKUP_DIR: dir };
  const cli = (args) => new Promise((done) => execFile(process.execPath, [script, ...args], { env }, (error, stdout, stderr) => done({ code: error ? error.code : 0, out: stdout + stderr })));
  try {
    const refused = await cli(['--check']);
    assert.equal(refused.code, 1);
    assert.doesNotMatch(refused.out, /TOPSECRET/);
    status = 200;
    assert.equal((await cli(['--check'])).code, 0);
    const full = await cli([]);
    assert.equal(full.code, 0);
    assert.match(full.out, /downloaded 0/);
    assert.ok(fs.existsSync(path.join(dir, 'manifest.json')));
    const missing = { ...process.env, FLOUGHT_BACKUP_DIR: dir }; delete missing.SUPABASE_SECRET_KEY;
    assert.equal(spawnSync(process.execPath, [script], { env: missing, encoding: 'utf8' }).status, 1);
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
