// Weekly logical backup of the production database (the free Supabase plan has no automatic backups).
//
//   FLOUGHT_DB_URL    required. The session-pooler connection string from Supabase, set as a user environment
//                     variable on this machine. Never put it in the repo, a file in the repo or chat.
//   FLOUGHT_BACKUP_DIR  optional. Defaults to ~/flought-backups.
//   FLOUGHT_BACKUP_KEEP optional. How many dumps to keep. Defaults to 8.
//
//   node scripts/backup-db.mjs          take a backup
//   node scripts/backup-db.mjs --check  only check the setup (pg_dump present, variable set, folder writable)
//
// The dump covers the schemas the app owns plus auth (accounts must come back with their pages). Storage files are not
// in a database dump; uploaded images need their own copy. See docs/operations/backups.md.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, unlinkSync, accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const SCHEMAS = ['public', 'private', 'auth'];

export function backupFileName(now = new Date()) {
  return `flought-${now.toISOString().replace(/[:.]/g, '-')}.dump`;
}

export function buildDumpArgs(connection, file) {
  return ['--format=custom', '--no-owner', '--no-privileges', ...SCHEMAS.flatMap((schema) => ['--schema', schema]), '--file', file, connection];
}

// Keeps the newest `keep` dumps and returns the names it removed.
export function pruneBackups(dir, keep, remove = unlinkSync) {
  const dumps = readdirSync(dir).filter((name) => /^flought-.*\.dump$/.test(name))
    .map((name) => ({ name, time: statSync(join(dir, name)).mtimeMs })).sort((a, b) => b.time - a.time);
  const old = dumps.slice(Math.max(1, keep));
  for (const { name } of old) remove(join(dir, name));
  return old.map(({ name }) => name);
}

function fail(message) {
  console.error(`backup: ${message}`);
  process.exit(1);
}

function run() {
  const check = process.argv.includes('--check');
  const connection = process.env.FLOUGHT_DB_URL;
  const dir = process.env.FLOUGHT_BACKUP_DIR || join(homedir(), 'flought-backups');
  const keep = Number.parseInt(process.env.FLOUGHT_BACKUP_KEEP || '8', 10);
  if (!connection) fail('FLOUGHT_DB_URL is not set. Set it as a user environment variable; do not paste it into chat or a file in the repo.');
  if (!/^postgres(ql)?:\/\//.test(connection)) fail('FLOUGHT_DB_URL does not look like a Postgres connection string.');
  if (!Number.isInteger(keep) || keep < 1) fail('FLOUGHT_BACKUP_KEEP must be a whole number of at least 1.');
  mkdirSync(dir, { recursive: true });
  try { accessSync(dir, constants.W_OK); } catch { fail(`the backup folder ${dir} is not writable.`); }
  const version = spawnSync('pg_dump', ['--version'], { encoding: 'utf8' });
  if (version.error || version.status !== 0) fail('pg_dump was not found on PATH. Install PostgreSQL client tools (version 17 or newer).');
  if (check) {
    console.log(`backup: setup is ready (${version.stdout.trim()}, folder ${dir}, keeping ${keep}).`);
    return;
  }
  const file = join(dir, backupFileName());
  // The connection string goes to pg_dump as an argument and is never echoed; pg_dump's own output is shown with it removed.
  const result = spawnSync('pg_dump', buildDumpArgs(connection, file), { encoding: 'utf8' });
  const redact = (text) => String(text || '').split(connection).join('[connection string]');
  if (result.status !== 0) {
    if (result.stderr) console.error(redact(result.stderr).trim());
    fail(`pg_dump failed with status ${result.status}.`);
  }
  const removed = pruneBackups(dir, keep);
  console.log(`backup: wrote ${file} (${Math.round(statSync(file).size / 1024)} KB); removed ${removed.length} old dump(s).`);
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`).href) run();
