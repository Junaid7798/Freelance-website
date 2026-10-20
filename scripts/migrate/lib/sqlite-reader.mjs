import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

export function openReadonlySqlite(dataDir) {
  const file = path.join(dataDir, 'flought.sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  db.exec('PRAGMA query_only = ON;');
  return db;
}

export function readSqliteSnapshot(db) {
  const profiles = db.prepare('SELECT username, owner, draft, published, revision, updated_at FROM profiles').all();
  const leads = db.prepare('SELECT id, username, email, captured_at FROM leads').all();
  const assets = db.prepare('SELECT id, owner, mime, created_at FROM assets').all();
  const publishedAssets = db.prepare('SELECT username, asset_id FROM published_profile_assets').all();
  const entitlements = db.prepare('SELECT username, tier, status, notify_email FROM entitlements').all();
  const hostnames = db.prepare(
    'SELECT hostname, username, owner, hostname_status, ssl_status, target, updated_at FROM custom_hostnames',
  ).all();
  return { profiles, leads, assets, publishedAssets, entitlements, hostnames };
}
