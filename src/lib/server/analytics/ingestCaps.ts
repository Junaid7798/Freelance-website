import 'server-only';
import type { DatabaseSync } from 'node:sqlite';
import { HttpError } from '../http';

export const INGEST_CAP_MESSAGE = 'Traffic collection capacity reached. Please retry later.';

export function assertSqliteIngestCapacity(db: DatabaseSync, username: string, day: string): void {
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const globalMinute = db.prepare('SELECT COUNT(*) AS total FROM traffic_events WHERE created_at > ?').get(minuteAgo) as { total: number };
  if (globalMinute.total >= 300) throw new HttpError(429, INGEST_CAP_MESSAGE);
  const profileMinute = db.prepare('SELECT COUNT(*) AS total FROM traffic_events WHERE username = ? AND created_at > ?').get(username, minuteAgo) as { total: number };
  if (profileMinute.total >= 60) throw new HttpError(429, INGEST_CAP_MESSAGE);
  const globalDaily = db.prepare(`SELECT COALESCE(SUM(views + clicks), 0) AS total FROM traffic_daily WHERE day = ? AND block_id = ''`).get(day) as { total: number };
  if (globalDaily.total >= 10_000) throw new HttpError(429, INGEST_CAP_MESSAGE);
  const profileDaily = db.prepare(`SELECT COALESCE(SUM(views + clicks), 0) AS total FROM traffic_daily WHERE day = ? AND username = ? AND block_id = ''`).get(day, username) as { total: number };
  if (profileDaily.total >= 2500) throw new HttpError(429, INGEST_CAP_MESSAGE);
  const totalEvents = db.prepare('SELECT COUNT(*) AS total FROM traffic_events').get() as { total: number };
  if (totalEvents.total >= 300_000) throw new HttpError(429, INGEST_CAP_MESSAGE);
  const totalDaily = db.prepare('SELECT COUNT(*) AS total FROM traffic_daily').get() as { total: number };
  if (totalDaily.total >= 100_000) throw new HttpError(429, INGEST_CAP_MESSAGE);
}
