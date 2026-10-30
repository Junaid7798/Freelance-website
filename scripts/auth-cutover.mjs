import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertSameSnapshot, authMetadataForUser, callRpc, createManifest, cutoverUsers,
  hasSeededCohort, listAllUsers, normalizeProjectUrl, readCutoverStatus, validateManifest,
} from './auth-cutover/lib.mjs';

export async function readStatus(client) {
  return readCutoverStatus(await callRpc(client, 'auth_cutover_status'));
}

export async function snapshotCutover(client, projectUrl) {
  const status = await readStatus(client);
  const users = await listAllUsers(client);
  const cohort = cutoverUsers(users, status.cutoverAt);
  const manifest = createManifest(projectUrl, status.cutoverAt, cohort);
  return { manifest, confirmed: cohort.filter((user) => user.email_confirmed_at).length };
}

async function readAdminUser(client, id) {
  const { data, error } = await client.auth.admin.getUserById(id);
  if (error) throw new Error(`Could not read snapshot user ${id}: ${error.message || 'request failed'}`);
  if (!data?.user || data.user.id !== id) throw new Error(`Snapshot user ${id} is no longer available.`);
  return data.user;
}

async function writeAdminMetadata(client, user, appMetadata) {
  const { error } = await client.auth.admin.updateUserById(user.id, { app_metadata: appMetadata });
  if (error) throw new Error(`Could not seed auth metadata for snapshot user ${user.id}: ${error.message || 'request failed'}`);
}

export async function applyCutover(client, manifest, projectUrl, { finalize = false } = {}) {
  const status = await readStatus(client);
  validateManifest(manifest, projectUrl, status.cutoverAt);
  if (status.finalizedAt) throw new Error('Cutover is already finalized; metadata seeding is closed.');
  const listedUsers = await listAllUsers(client);
  assertSameSnapshot(manifest, listedUsers, status.cutoverAt);
  let updated = 0;
  let unchanged = 0;
  for (const id of manifest.userIds) {
    const user = await readAdminUser(client, id);
    if (!cutoverUsers([user], status.cutoverAt).length) throw new Error(`Snapshot user ${id} is newer than the cutoff.`);
    const nextMetadata = authMetadataForUser(user);
    if (JSON.stringify(nextMetadata) === JSON.stringify(user.app_metadata ?? {})) {
      unchanged += 1;
      continue;
    }
    await writeAdminMetadata(client, user, nextMetadata);
    updated += 1;
  }
  const validatedUsers = await listAllUsers(client);
  assertSameSnapshot(manifest, validatedUsers, status.cutoverAt);
  if (!hasSeededCohort(validatedUsers, status.cutoverAt)) {
    throw new Error('Cohort validation failed; no finalization RPC was called.');
  }
  if (finalize) {
    const result = await callRpc(client, 'finalize_auth_cutover');
    if (result !== true) throw new Error('finalize_auth_cutover did not confirm finalization.');
  }
  return { updated, unchanged, finalized: finalize };
}

export function parseArgs(argv) {
  const options = { apply: false, finalize: false, manifestPath: null, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--apply') options.apply = true;
    else if (argument === '--finalize') options.finalize = true;
    else if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument === '--manifest') options.manifestPath = argv[++index] || null;
    else if (argument.startsWith('--manifest=')) options.manifestPath = argument.slice('--manifest='.length);
    else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!options.help && !options.manifestPath) throw new Error('Pass --manifest with an absolute path outside .data.');
  if (options.finalize && !options.apply) throw new Error('--finalize requires --apply so the manifest cohort is seeded and validated first.');
  return options;
}

export function manifestLocation(value, dataDir) {
  if (!path.isAbsolute(value)) throw new Error('Manifest path must be absolute.');
  const resolved = path.resolve(value);
  const relative = path.relative(dataDir, resolved);
  const outsideDataDir = relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
  if (!relative || !outsideDataDir) {
    throw new Error('Manifest must be stored outside the persistent data directory.');
  }
  return resolved;
}

function serviceClient(env) {
  const urlValue = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!urlValue || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in the process environment.');
  const url = normalizeProjectUrl(urlValue);
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return { client, url };
}

export async function runAuthCutover(argv = process.argv.slice(2), env = process.env) {
  const options = parseArgs(argv);
  if (options.help) return { help: true };
  const dataValue = env.FLOUGHT_DATA_DIR;
  if (dataValue && !path.isAbsolute(dataValue)) throw new Error('FLOUGHT_DATA_DIR must be absolute.');
  const dataDir = path.resolve(dataValue || path.join(process.cwd(), '.data'));
  const manifestPath = manifestLocation(options.manifestPath, dataDir);
  const { client, url } = serviceClient(env);
  if (!options.apply) {
    const { manifest, confirmed } = await snapshotCutover(client, url);
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return { dryRun: true, manifestPath, accounts: manifest.userIds.length, confirmed };
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  return { dryRun: false, manifestPath, ...await applyCutover(client, manifest, url, { finalize: options.finalize }) };
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  runAuthCutover().then((result) => {
    if (result.help) {
      console.log('node scripts/auth-cutover.mjs --manifest ABSOLUTE_PATH [--apply --finalize]');
      return;
    }
    if (result.dryRun) console.log(`Dry run: ${result.accounts} snapshot accounts (${result.confirmed} provider-confirmed). Manifest: ${result.manifestPath}`);
    else console.log(`Cutover seed complete: ${result.updated} updated, ${result.unchanged} unchanged${result.finalized ? ', finalized' : ''}.`);
  }).catch((error) => {
    console.error(error.message || 'Auth cutover failed.');
    process.exitCode = 1;
  });
}
