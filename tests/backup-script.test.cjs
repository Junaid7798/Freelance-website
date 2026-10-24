const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const script = path.resolve(__dirname, '..', 'scripts', 'backup-db.mjs');
const load = () => import(pathToFileURL(script).href);

test('the dump arguments cover the app schemas, drop owners and keep the connection last', async () => {
  const { buildDumpArgs, SCHEMAS, backupFileName } = await load();
  assert.deepEqual(SCHEMAS, ['public', 'private', 'auth']);
  const args = buildDumpArgs('postgresql://example.invalid:5432/postgres', '/tmp/x.dump');
  assert.equal(args.at(-1), 'postgresql://example.invalid:5432/postgres');
  assert.ok(args.includes('--no-owner') && args.includes('--format=custom'));
  assert.deepEqual(args.filter((_, index) => args[index - 1] === '--schema'), SCHEMAS);
  assert.match(backupFileName(new Date('2026-10-24T07:08:09.123Z')), /^flought-2026-10-24T07-08-09-123Z\.dump$/);
});

test('pruning keeps the newest dumps and never touches other files', async () => {
  const { pruneBackups } = await load();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-backup-'));
  try {
    for (let index = 0; index < 5; index += 1) {
      const file = path.join(dir, `flought-${index}.dump`);
      fs.writeFileSync(file, 'x');
      fs.utimesSync(file, new Date(2026, 0, index + 1), new Date(2026, 0, index + 1));
    }
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'keep me');
    const removed = pruneBackups(dir, 2);
    assert.deepEqual(removed.sort(), ['flought-0.dump', 'flought-1.dump', 'flought-2.dump']);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['flought-3.dump', 'flought-4.dump', 'notes.txt']);
    assert.deepEqual(pruneBackups(dir, 0), ['flought-3.dump'], 'at least one dump is always kept');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('without the connection variable the script stops with a clear message and prints no secret', () => {
  const env = { ...process.env }; delete env.FLOUGHT_DB_URL;
  const run = spawnSync(process.execPath, [script, '--check'], { env, encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /FLOUGHT_DB_URL is not set/);
  const bad = spawnSync(process.execPath, [script, '--check'], { env: { ...env, FLOUGHT_DB_URL: 'not-a-url' }, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.doesNotMatch(bad.stderr, /not-a-url/);
});

test('pg_dump is only found in fixed install folders, never through PATH', async () => {
  const { findPgDump } = await load();
  const present = (...files) => (file) => files.includes(file);
  const noDirs = () => [];
  assert.equal(findPgDump({ PATH: '/tmp/evil' }, 'linux', present('/tmp/evil/pg_dump'), noDirs), null);
  assert.equal(findPgDump({}, 'linux', present(path.join('/usr/bin', 'pg_dump')), noDirs), path.join('/usr/bin', 'pg_dump'));
  const versions = (dir) => (dir === '/usr/lib/postgresql' ? ['9.6', '17', '16'] : []);
  const newest = path.join('/usr/lib/postgresql', '17', 'bin', 'pg_dump');
  assert.equal(findPgDump({}, 'linux', present(newest), versions), newest);
  const winDirs = (dir) => (dir.endsWith('PostgreSQL') ? ['16', '17'] : []);
  const winDump = path.join('D:\\PF', 'PostgreSQL', '17', 'bin', 'pg_dump.exe');
  assert.equal(findPgDump({ ProgramFiles: 'D:\\PF' }, 'win32', present(winDump), winDirs), winDump);
});

test('the pg_dump override must be an existing absolute path', async () => {
  const { findPgDump } = await load();
  const abs = path.resolve('pg_dump-test');
  assert.equal(findPgDump({ FLOUGHT_PG_DUMP: abs }, 'linux', () => true, () => []), abs);
  assert.equal(findPgDump({ FLOUGHT_PG_DUMP: 'pg_dump' }, 'linux', () => true, () => []), null);
  assert.equal(findPgDump({ FLOUGHT_PG_DUMP: abs }, 'linux', () => false, () => []), null);
});
