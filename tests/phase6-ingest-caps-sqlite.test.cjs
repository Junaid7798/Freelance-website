const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { loadTs } = require('./helpers.cjs');

test('sqlite ingest caps mirror production limits and return 429', () => {
  const cache = new Map();
  const { assertSqliteIngestCapacity, INGEST_CAP_MESSAGE } = loadTs('src/lib/server/analytics/ingestCaps.ts', {}, cache);
  const { HttpError } = loadTs('src/lib/server/http.ts', {}, cache);
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE traffic_events (id TEXT PRIMARY KEY, username TEXT, created_at TEXT);
    CREATE TABLE traffic_daily (username TEXT, day TEXT, block_id TEXT, views INTEGER, clicks INTEGER);`);
  const day = new Date().toISOString().slice(0, 10);
  const insert = db.prepare(`INSERT INTO traffic_events (id, username, created_at) VALUES (?, 'demo', ?)`);
  const now = new Date().toISOString();
  for (let i = 0; i < 300; i += 1) insert.run(`evt-${i}`, now);
  assert.throws(() => assertSqliteIngestCapacity(db, 'demo', day), (error) => error instanceof HttpError && error.status === 429 && error.message === INGEST_CAP_MESSAGE);
});
