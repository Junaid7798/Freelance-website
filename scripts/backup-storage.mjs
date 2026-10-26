// Incremental copy of the uploaded images in Supabase Storage (a database dump does not contain them).
//
//   NEXT_PUBLIC_SUPABASE_URL  required. The project URL, https://<ref>.supabase.co.
//   SUPABASE_SECRET_KEY       required. The service key, set as a user environment variable on this machine.
//                             Never put it in the repo, a file in the repo or chat. It is never printed.
//   FLOUGHT_BACKUP_DIR        optional. Defaults to ~/flought-backups/storage.
//
//   node scripts/backup-storage.mjs          copy new and changed files
//   node scripts/backup-storage.mjs --check  only check the setup (variables, folder writable, storage reachable)
//
// Files are mirrored as <folder>/<bucket>/<object path>. manifest.json (in <folder>) records name, size, updated_at and
// etag, so a rerun downloads only what is new or changed. Local files are never deleted, even after the object is gone.
// See docs/operations/backups.md.
import { mkdirSync, accessSync, readFileSync, writeFileSync, renameSync, existsSync, statSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const BUCKETS = ['profile-media'];
export const MANIFEST_NAME = 'manifest.json';
export const PAGE_SIZE = 100;
export const ATTEMPTS = 4;
const RETRY_DELAY_MS = 1000;
const STORAGE_PATH = '/storage/v1/object';
const BUCKET_PATTERN = /^[a-z0-9][a-z0-9_-]*$/i;
const TRANSIENT_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

// Replaces every occurrence of the secret so it can never reach a log line.
export function redact(text, secret) {
  const value = String(text ?? '');
  return secret ? value.split(secret).join('[key]') : value;
}

export function defaultBackupDir(env = process.env, home = homedir()) {
  return env.FLOUGHT_BACKUP_DIR || join(home, 'flought-backups', 'storage');
}

// Returns the absolute local path for an object, or null when the name could escape the backup folder.
export function safeTarget(root, bucket, objectName) {
  if (typeof objectName !== 'string' || !objectName || !BUCKET_PATTERN.test(bucket)) return null;
  if (/[\\\0:]/.test(objectName) || objectName.startsWith('/')) return null;
  if (objectName.split('/').some((part) => part === '' || part === '.' || part === '..')) return null;
  const base = resolve(root);
  const target = resolve(base, bucket, objectName);
  const inside = relative(base, target);
  return inside && !inside.startsWith('..') && !isAbsolute(inside) && target.startsWith(base + sep) ? target : null;
}

export function readManifest(file, read = readFileSync) {
  try {
    const parsed = JSON.parse(read(file, 'utf8'));
    return parsed && typeof parsed.files === 'object' && parsed.files ? parsed : { files: {} };
  } catch { return { files: {} }; }
}

export function writeManifest(file, manifest, write = writeFileSync, rename = renameSync) {
  const temp = `${file}.tmp`;
  write(temp, `${JSON.stringify({ ...manifest, savedAt: new Date().toISOString() }, null, 2)}\n`);
  rename(temp, file);
}

export function manifestEntry(item) {
  return { size: item.metadata?.size ?? null, updated_at: item.updated_at ?? null, etag: item.metadata?.eTag ?? null };
}

// True when the object is new, differs from the manifest, or its local copy is missing or the wrong size.
export function needsDownload(item, previous, localSize) {
  if (!previous || localSize === null) return true;
  const now = manifestEntry(item);
  if (now.etag !== previous.etag || now.updated_at !== previous.updated_at || now.size !== previous.size) return true;
  return previous.size !== null && localSize !== previous.size;
}

export function isTransient(error) {
  return !error.status || TRANSIENT_STATUS.has(error.status);
}

export async function withRetry(action, { attempts = ATTEMPTS, delay = RETRY_DELAY_MS, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try { return await action(); } catch (error) {
      last = error;
      if (attempt === attempts || !isTransient(error)) break;
      await sleep(delay * attempt);
    }
  }
  throw last;
}

function authHeaders(key) {
  // New sb_secret_ keys are not JWTs and must go in apikey alone; legacy service_role keys are JWTs and also work as a bearer token.
  return key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

async function request(config, path, init) {
  let response;
  try {
    response = await config.fetchFn(`${config.url}${STORAGE_PATH}${path}`, { ...init, headers: { ...authHeaders(config.key), ...init.headers } });
  } catch (error) {
    throw Object.assign(new Error(`network error: ${error?.cause?.code || error?.message || 'unknown'}`), { status: 0 });
  }
  if (!response.ok) throw Object.assign(new Error(`storage answered HTTP ${response.status}`), { status: response.status });
  return response;
}

const encodePath = (name) => name.split('/').map(encodeURIComponent).join('/');

async function listPage(config, bucket, prefix, offset, limit) {
  const body = JSON.stringify({ prefix, limit, offset, sortBy: { column: 'name', order: 'asc' } });
  const response = await withRetry(() => request(config, `/list/${encodeURIComponent(bucket)}`, { method: 'POST', body, headers: { 'content-type': 'application/json' } }), config.retry);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('storage returned an unexpected listing');
  return rows;
}

// Lists every object under a prefix, following pages and descending into folders (rows with no id).
export async function listObjects(config, bucket, prefix = '', limit = PAGE_SIZE) {
  const found = [];
  for (let offset = 0; ; offset += limit) {
    const rows = await listPage(config, bucket, prefix, offset, limit);
    for (const row of rows) {
      const name = prefix ? `${prefix}/${row.name}` : row.name;
      if (row.id) found.push({ ...row, name });
      else found.push(...await listObjects(config, bucket, name, limit));
    }
    if (rows.length < limit) return found;
  }
}

async function fetchBytes(config, bucket, name, expectedSize) {
  return withRetry(async () => {
    const reply = await request(config, `/${encodeURIComponent(bucket)}/${encodePath(name)}`, { method: 'GET', headers: {} });
    const bytes = Buffer.from(await reply.arrayBuffer());
    if (typeof expectedSize === 'number' && bytes.length !== expectedSize) throw new Error('downloaded size does not match the listing');
    return bytes;
  }, config.retry);
}

function saveFile(target, bytes, fs) {
  fs.mkdirSync(dirname(target), { recursive: true });
  const temp = `${target}.part`;
  fs.writeFileSync(temp, bytes);
  fs.renameSync(temp, target);
}

function localSizeOf(target, fs) {
  try { return fs.exists(target) ? fs.size(target) : null; } catch { return null; }
}

const realFs = {
  mkdirSync, writeFileSync, renameSync, exists: existsSync, size: (file) => statSync(file).size,
};

// Copies one bucket. Never throws for a single bad file; failures are collected so the rest still gets saved.
export async function backupBucket(config, bucket, manifest, fs = realFs) {
  const result = { downloaded: 0, unchanged: 0, skipped: [], failed: [] };
  for (const item of await listObjects(config, bucket)) {
    const target = safeTarget(config.dir, bucket, item.name);
    if (!target) { result.skipped.push(item.name); continue; }
    const key = `${bucket}/${item.name}`;
    if (!needsDownload(item, manifest.files[key], localSizeOf(target, fs))) { result.unchanged += 1; continue; }
    try {
      saveFile(target, await fetchBytes(config, bucket, item.name, item.metadata?.size), fs);
      manifest.files[key] = manifestEntry(item);
      result.downloaded += 1;
    } catch (error) {
      result.failed.push(`${key}: ${redact(error.message, config.key)}`);
    }
  }
  return result;
}

export function readConfig(env = process.env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = env.SUPABASE_SECRET_KEY?.trim();
  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set.');
  if (!key) throw new Error('SUPABASE_SECRET_KEY is not set. Set it as a user environment variable; do not paste it into chat or a file in the repo.');
  if (!/^https?:\/\/[^/\s]+$/.test(url)) throw new Error('NEXT_PUBLIC_SUPABASE_URL must look like https://<project>.supabase.co.');
  const bad = BUCKETS.find((bucket) => !BUCKET_PATTERN.test(bucket));
  if (bad) throw new Error('a bucket name is not valid.');
  return { url, key, dir: resolve(defaultBackupDir(env)) };
}

export function ensureWritable(dir) {
  mkdirSync(dir, { recursive: true });
  try { accessSync(dir, constants.W_OK); } catch { throw new Error(`the backup folder ${dir} is not writable.`); }
}

// Reaches storage with the key by asking for one row per bucket; downloads nothing.
export async function checkSetup(config) {
  ensureWritable(config.dir);
  for (const bucket of BUCKETS) await listPage(config, bucket, '', 0, 1);
}

export async function backupAll(config, fs = realFs) {
  ensureWritable(config.dir);
  const file = join(config.dir, MANIFEST_NAME);
  const manifest = readManifest(file);
  manifest.files ??= {};
  const total = { downloaded: 0, unchanged: 0, skipped: [], failed: [] };
  try {
    for (const bucket of BUCKETS) {
      const part = await backupBucket(config, bucket, manifest, fs);
      total.downloaded += part.downloaded;
      total.unchanged += part.unchanged;
      total.skipped.push(...part.skipped);
      total.failed.push(...part.failed);
    }
  } catch (error) {
    total.failed.push(redact(error.message, config.key));
  } finally {
    writeManifest(file, manifest);
  }
  return total;
}

function fail(message, secret) {
  console.error(`storage backup: ${redact(message, secret)}`);
  process.exit(1);
}

export function summarize(total) {
  const skipped = total.skipped.length ? `, skipped ${total.skipped.length} unsafe name(s)` : '';
  return `downloaded ${total.downloaded}, unchanged ${total.unchanged}${skipped}, failed ${total.failed.length}`;
}

async function run() {
  let config;
  try { config = readConfig(); } catch (error) { fail(error.message); }
  config.fetchFn = fetch;
  try {
    if (process.argv.includes('--check')) {
      await checkSetup(config);
      console.log(`storage backup: setup is ready (storage reachable, folder ${config.dir}).`);
      return;
    }
    const total = await backupAll(config);
    for (const line of total.failed) console.error(`storage backup: ${line}`);
    for (const name of total.skipped) console.error(`storage backup: skipped unsafe object name ${JSON.stringify(name)}`);
    if (total.failed.length) fail(`finished with errors (${summarize(total)}). Rerun to retry the failed files.`, config.key);
    console.log(`storage backup: ${summarize(total)} in ${config.dir}.`);
  } catch (error) { fail(error.message, config.key); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
