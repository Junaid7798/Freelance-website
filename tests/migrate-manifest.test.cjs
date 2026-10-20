const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createHash, randomBytes } = require('node:crypto');

async function loadExport() {
  return import('../scripts/migrate/export-sqlite.mjs');
}

function createSchema(db) {
  db.exec(`
    CREATE TABLE profiles (
      username TEXT PRIMARY KEY, owner TEXT NOT NULL, draft TEXT NOT NULL,
      published TEXT, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL
    );
    CREATE TABLE leads (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, email TEXT NOT NULL, captured_at TEXT NOT NULL
    );
    CREATE TABLE assets (id TEXT PRIMARY KEY, owner TEXT NOT NULL, mime TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE published_profile_assets (username TEXT NOT NULL, asset_id TEXT NOT NULL, PRIMARY KEY (username, asset_id));
    CREATE TABLE entitlements (username TEXT PRIMARY KEY, tier TEXT NOT NULL, status TEXT NOT NULL, notify_email TEXT);
    CREATE TABLE custom_hostnames (
      hostname TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, owner TEXT NOT NULL,
      hostname_status TEXT NOT NULL, ssl_status TEXT NOT NULL, target TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
}

function seedStore(dir, ownerToken) {
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'flought.sqlite'));
  createSchema(db);
  const owner = createHash('sha256').update(ownerToken).digest('hex');
  const draft = JSON.stringify({ id: 'profile-1', username: 'migrate-me', displayName: 'Migrate', blocks: [], theme: { preset: 'flought-light' } });
  db.prepare('INSERT INTO profiles (username, owner, draft, published, revision, updated_at) VALUES (?, ?, ?, ?, 1, ?)')
    .run('migrate-me', owner, draft, draft, new Date().toISOString());
  db.close();
}

test('export builds manifest counts and digests from readonly sqlite', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-migrate-'));
  seedStore(dir, randomBytes(32).toString('hex'));
  const { exportFromSqlite } = await loadExport();
  const manifest = exportFromSqlite(dir);
  assert.equal(manifest.counts.profiles, 1);
  assert.equal(manifest.profiles[0].draft.theme.preset, 'flought-light');
  assert.match(manifest.digests.profiles, /^[a-f0-9]{64}$/);
});

test('export rejects account-prefixed owners', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-migrate-'));
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'flought.sqlite'));
  createSchema(db);
  const draft = JSON.stringify({ id: 'p2', username: 'claimed', displayName: 'X', blocks: [] });
  db.prepare('INSERT INTO profiles (username, owner, draft, published, revision, updated_at) VALUES (?, ?, ?, null, 1, ?)')
    .run('claimed', 'account:00000000-0000-0000-0000-000000000001', draft, new Date().toISOString());
  db.close();
  const { exportFromSqlite } = await loadExport();
  assert.throws(() => exportFromSqlite(dir), /non-legacy owner/);
});
