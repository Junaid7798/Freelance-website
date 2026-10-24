import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { backfillPublishedAssets } from './publishedAssets';

let database: DatabaseSync | undefined;

const PRODUCTION_BUILD_PHASE = 'phase-production-build';

export function assertProductionStorage(): void {
  if (process.env.NEXT_PHASE === PRODUCTION_BUILD_PHASE) return;
  const backend = process.env.FLOUGHT_DATA_BACKEND || 'sqlite';
  if (process.env.NODE_ENV === 'production' && backend === 'sqlite' && process.env.FLOUGHT_PERSISTENT_VOLUME !== 'true') {
    throw new Error('Production sqlite requires FLOUGHT_PERSISTENT_VOLUME=true on a persistent volume.');
  }
}

export function dataDirectory(): string {
  const configured = process.env.FLOUGHT_DATA_DIR;
  if (configured && !path.isAbsolute(configured)) throw new Error('FLOUGHT_DATA_DIR must be an absolute path.');
  return configured || path.join(process.cwd(), '.data');
}

function ensureEntitlementColumns(database: DatabaseSync): void {
  const columns = database.prepare('PRAGMA table_info(entitlements)').all() as { name?: string }[];
  const names = new Set(columns.map((column) => column.name));
  if (!names.has('source')) database.exec(`ALTER TABLE entitlements ADD COLUMN source TEXT NOT NULL DEFAULT 'manual'`);
  if (!names.has('ends_at')) database.exec('ALTER TABLE entitlements ADD COLUMN ends_at TEXT');
}

export function getDatabase(): DatabaseSync {
  if (database) return database;
  assertProductionStorage();
  const directory = dataDirectory();
  mkdirSync(directory, { recursive: true });
  const next = new DatabaseSync(path.join(directory, 'flought.sqlite'));
  next.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS profiles (
      username TEXT PRIMARY KEY, owner TEXT NOT NULL, draft TEXT NOT NULL,
      published TEXT, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS profiles_owner ON profiles(owner);
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY, username TEXT NOT NULL REFERENCES profiles(username),
      email TEXT NOT NULL, captured_at TEXT NOT NULL, UNIQUE(username, email)
    );
    CREATE TABLE IF NOT EXISTS waitlist (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, audience TEXT NOT NULL,
      handle_reservation TEXT UNIQUE, source TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, mime TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS published_profile_assets (
      username TEXT NOT NULL REFERENCES profiles(username) ON DELETE CASCADE,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      PRIMARY KEY (username, asset_id)
    );
    CREATE TABLE IF NOT EXISTS entitlements (
      username TEXT PRIMARY KEY, tier TEXT NOT NULL, status TEXT NOT NULL, notify_email TEXT,
      source TEXT NOT NULL DEFAULT 'manual', ends_at TEXT
    );
    CREATE TABLE IF NOT EXISTS mail_outbox (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, lead_id TEXT NOT NULL UNIQUE,
      recipient TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
      next_attempt_at TEXT NOT NULL, provider_id TEXT, last_error TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_hostnames (
      hostname TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, owner TEXT NOT NULL,
      hostname_status TEXT NOT NULL, ssl_status TEXT NOT NULL, target TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS traffic_events (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, kind TEXT NOT NULL, block_id TEXT NOT NULL DEFAULT '',
      delivery_key TEXT NOT NULL, browser TEXT NOT NULL, device TEXT NOT NULL, country TEXT,
      created_at TEXT NOT NULL, UNIQUE(username, delivery_key)
    );
    CREATE TABLE IF NOT EXISTS traffic_daily (
      username TEXT NOT NULL, day TEXT NOT NULL, block_id TEXT NOT NULL DEFAULT '',
      views INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (username, day, block_id)
    );
  `);
  ensureEntitlementColumns(next);
  backfillPublishedAssets(next);
  database = next;
  return next;
}
