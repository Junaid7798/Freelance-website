import type { DatabaseSync } from 'node:sqlite';
import { getDatabase } from './database';
import { profileAssetIds } from './profileAssetIds';

export function syncPublishedAssets(username: string, published: unknown | null): void {
  const db = getDatabase();
  db.prepare('DELETE FROM published_profile_assets WHERE username = ?').run(username);
  if (!published) return;
  const insert = db.prepare('INSERT OR IGNORE INTO published_profile_assets (username, asset_id) VALUES (?, ?)');
  for (const assetId of profileAssetIds(published)) insert.run(username, assetId);
}

export function assetIsPublished(assetId: string): boolean {
  return Boolean(getDatabase().prepare('SELECT 1 FROM published_profile_assets WHERE asset_id = ?').get(assetId));
}

export function backfillPublishedAssets(db: DatabaseSync): void {
  const count = db.prepare('SELECT COUNT(*) AS total FROM published_profile_assets').get() as { total?: number };
  if (Number(count?.total) > 0) return;
  const insert = db.prepare('INSERT OR IGNORE INTO published_profile_assets (username, asset_id) VALUES (?, ?)');
  const rows = db.prepare('SELECT username, published FROM profiles WHERE published IS NOT NULL').all() as { username: string; published: string }[];
  for (const row of rows) {
    try {
      for (const assetId of profileAssetIds(JSON.parse(row.published))) insert.run(row.username, assetId);
    } catch { /* skip unreadable published documents */ }
  }
}
