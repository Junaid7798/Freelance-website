// Applies every supabase/migrations/*.sql to a throwaway local Postgres, then runs
// scripts/db-test/scenarios/*.sql. Local only: never contacts Supabase or any remote service.
// Skips (exit 0) when PostgreSQL binaries are not installed, like scripts/rls-check.mjs.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const migrationsDir = path.join(root, 'supabase', 'migrations');
const scenariosDir = path.join(here, 'scenarios');
const PORT = String(process.env.FLOUGHT_DB_TEST_PORT || 54329);
const DB = 'flought_test';
const exe = process.platform === 'win32' ? '.exe' : '';

function candidateBinDirs() {
  const dirs = [];
  if (process.env.FLOUGHT_PG_BIN) dirs.push(process.env.FLOUGHT_PG_BIN);
  for (const entry of (process.env.PATH || '').split(path.delimiter)) if (entry) dirs.push(entry);
  if (process.platform === 'win32') {
    dirs.push(path.join(homedir(), 'scoop', 'apps', 'postgresql', 'current', 'bin'));
    for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)) {
      const pg = path.join(base, 'PostgreSQL');
      if (existsSync(pg)) {
        for (const v of readdirSync(pg).sort().reverse()) dirs.push(path.join(pg, v, 'bin'));
      }
    }
  } else {
    dirs.push('/usr/local/bin', '/opt/homebrew/bin');
    for (const base of ['/usr/lib/postgresql', '/opt/homebrew/opt']) {
      if (existsSync(base)) {
        for (const v of readdirSync(base).sort().reverse()) dirs.push(path.join(base, v, 'bin'));
      }
    }
  }
  return dirs;
}

function findBinaries() {
  for (const dir of candidateBinDirs()) {
    const found = Object.fromEntries(
      ['initdb', 'pg_ctl', 'psql'].map((name) => [name, path.join(dir, name + exe)]),
    );
    if (Object.values(found).every((file) => existsSync(file))) return found;
  }
  return null;
}

const bins = findBinaries();
if (!bins) {
  console.log('Database tests skipped: PostgreSQL binaries (initdb, pg_ctl, psql) were not found. '
    + 'Install PostgreSQL or set FLOUGHT_PG_BIN to its bin directory to run npm run db:test.');
  process.exit(0);
}

const dataDir = process.env.FLOUGHT_DB_TEST_DIR || path.join(tmpdir(), 'flought-db-test');
const clusterDir = path.join(dataDir, 'cluster');
const logFile = path.join(dataDir, 'postgres.log');
const connArgs = ['-h', '127.0.0.1', '-p', PORT, '-U', 'postgres', '-X', '-q'];

function run(file, args, options = {}) {
  return spawnSync(file, args, { encoding: 'utf8', windowsHide: true, ...options });
}

function psql(database, file, extra = []) {
  return run(bins.psql, [...connArgs, '-d', database, '-v', 'ON_ERROR_STOP=1', '-o', devNull, ...extra, '-f', file], {
    env: { ...process.env, PGCLIENTENCODING: 'UTF8', PGOPTIONS: '-c client_min_messages=warning' },
  });
}

function stopServer() {
  if (existsSync(path.join(clusterDir, 'postmaster.pid'))) {
    run(bins.pg_ctl, ['-D', clusterDir, '-m', 'immediate', '-w', 'stop']);
  }
}

function output(result) {
  return `${result.stdout || ''}${result.stderr || ''}`.trim();
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

async function main() {
  const started = Date.now();
  // A previous run may have left a server or directory behind; only our own temp directory is touched.
  stopServer();
  rmSync(dataDir, { recursive: true, force: true });
  mkdirSync(dataDir, { recursive: true });

  const init = run(bins.initdb, ['-D', clusterDir, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C']);
  if (init.status !== 0) return fail(`initdb failed:\n${output(init)}`);

  const options = `-p ${PORT} -c listen_addresses=127.0.0.1 -c fsync=off -c synchronous_commit=off `
    + '-c full_page_writes=off -c max_connections=20';
  const start = run(bins.pg_ctl, ['-D', clusterDir, '-l', logFile, '-o', options, '-w', 'start'],
    { stdio: 'ignore' }); // the server inherits piped stdio and would block spawnSync
  if (start.status !== 0) return fail(`pg_ctl start failed (port ${PORT} busy?):\n${output(start)}`);

  const version = run(bins.psql, [...connArgs, '-d', 'postgres', '-At', '-c', 'show server_version']);
  console.log(`Local PostgreSQL ${(version.stdout || '').trim()} on 127.0.0.1:${PORT}`);

  const create = run(bins.psql, [...connArgs, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', `create database ${DB}`]);
  if (create.status !== 0) return fail(`create database failed:\n${output(create)}`);

  const stubs = psql(DB, path.join(here, 'stubs.sql'));
  if (stubs.status !== 0) return fail(`Setup failed at scripts/db-test/stubs.sql:\n${output(stubs)}`);
  const migrations = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  const defects = [];
  for (const name of migrations) {
    const file = path.join(migrationsDir, name);
    let result = psql(DB, file, ['--single-transaction']);
    if (result.status !== 0) {
      // PL/pgSQL ends an IF condition at the first THEN, so `if x <> case ... when .. then ..` is a syntax error.
      // Record it as a defect, then retry with the CASE parenthesised so later migrations can still be exercised.
      const original = readFileSync(file, 'utf8');
      const patched = original.replace(/(\bif\s+p_amount\s*<>\s*)(case\b[\s\S]*?\bend)(\s+then\b)/g, '$1($2)$3');
      if (patched !== original) {
        const temp = path.join(dataDir, name);
        writeFileSync(temp, patched);
        const retry = psql(DB, temp, ['--single-transaction']);
        if (retry.status === 0) {
          defects.push(`${name}: does not apply on a clean database as written:\n${output(result).replace(/^/gm, '      ')}`);
          result = retry;
        }
      }
    }
    if (result.status !== 0) return fail(`Setup failed at supabase/migrations/${name}:
${output(result)}`);
  }
  console.log(`Applied stubs and ${migrations.length} migrations (${defects.length} needed a workaround).`);
  for (const defect of defects) console.log(`MIGRATION DEFECT  ${defect}`);
  if (defects.length) process.exitCode = 1;

  const scenarios = readdirSync(scenariosDir).filter((f) => f.endsWith('.sql')).sort();
  let failed = 0;
  for (const name of scenarios) {
    const begin = Date.now();
    const result = psql(DB, path.join(scenariosDir, name));
    const ms = Date.now() - begin;
    if (result.status === 0) {
      console.log(`PASS  ${name} (${ms} ms)`);
    } else {
      failed += 1;
      console.log(`FAIL  ${name} (${ms} ms)\n${output(result).replace(/^/gm, '      ')}`);
    }
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\n${scenarios.length - failed}/${scenarios.length} scenarios passed in ${seconds}s.`);
  if (failed) process.exitCode = 1;
  if (defects.length) console.log(`${defects.length} migration(s) did not apply as written (see MIGRATION DEFECT above).`);
}

try {
  await main();
} catch (error) {
  fail(`Database test harness error: ${error?.stack || error}`);
} finally {
  stopServer();
  if (!process.env.FLOUGHT_DB_TEST_KEEP) rmSync(dataDir, { recursive: true, force: true });
}
