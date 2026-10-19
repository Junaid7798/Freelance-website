import { randomUUID } from 'node:crypto';
import type { TrafficInput } from '../../analytics/event';
import type { TrafficSummary } from '../../analytics/summary';
import { normalizeHandle } from '../../handles';
import { getDatabase } from '../database';
import { sqliteProfileIsPro } from '../entitlements';
import { HttpError, requestCountry } from '../http';
import type { TrafficReceipt, TrafficStore } from './ingest';

function audience(userAgent: string): { browser: string; device: string } {
  const browser = /instagram/i.test(userAgent) ? 'instagram'
    : /tiktok|musical_ly/i.test(userAgent) ? 'tiktok'
    : /fban|fbav/i.test(userAgent) ? 'facebook'
    : 'browser';
  const device = /ipad|tablet/i.test(userAgent) ? 'tablet' : /mobile|iphone|android/i.test(userAgent) ? 'phone' : 'desktop';
  return { browser, device };
}

export function localTrafficStore(request: Request): TrafficStore {
  return {
    async published(handle: string) {
      const username = normalizeHandle(handle);
      const row = username ? getDatabase().prepare('SELECT published FROM profiles WHERE username = ?').get(username) : undefined;
      if (typeof row?.published !== 'string') return null;
      try { return JSON.parse(row.published) as unknown; }
      catch { return null; }
    },
    async ingest(input: TrafficInput): Promise<TrafficReceipt> {
      const db = getDatabase();
      const { browser, device } = audience(request.headers.get('user-agent') || '');
      const country = requestCountry(request);
      const day = new Date().toISOString().slice(0, 10);
      db.prepare(`DELETE FROM traffic_events WHERE created_at < ?`).run(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
      db.prepare(`DELETE FROM traffic_daily WHERE day < ?`).run(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
      const inserted = db.prepare(`INSERT INTO traffic_events (id, username, kind, block_id, delivery_key, browser, device, country, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(username, delivery_key) DO NOTHING`)
        .run(randomUUID(), input.handle, input.kind, input.blockId || '', input.deliveryKey, browser, device, country, new Date().toISOString());
      if (inserted.changes === 0) return { accepted: true, duplicate: true };
      db.prepare(`INSERT INTO traffic_daily (username, day, block_id, views, clicks) VALUES (?, ?, '', ?, ?)
        ON CONFLICT(username, day, block_id) DO UPDATE SET views = views + excluded.views, clicks = clicks + excluded.clicks`)
        .run(input.handle, day, input.kind === 'page_view' ? 1 : 0, input.kind === 'link_click' ? 1 : 0);
      if (input.kind === 'link_click' && input.blockId) {
        db.prepare(`INSERT INTO traffic_daily (username, day, block_id, views, clicks) VALUES (?, ?, ?, 0, 1)
          ON CONFLICT(username, day, block_id) DO UPDATE SET clicks = clicks + 1`).run(input.handle, day, input.blockId);
      }
      return { accepted: true, duplicate: false };
    },
  };
}

function grouped(rows: unknown[]): { label: string; count: number }[] {
  return rows.map((row) => ({ label: String((row as { label: string }).label), count: Number((row as { count: number }).count) }));
}

export function readLocalTraffic(handle: string, days: number, owner: string): TrafficSummary {
  const username = normalizeHandle(handle);
  if (!username) throw new HttpError(400, 'Choose a profile and a 1, 7, or 30 day range.');
  const db = getDatabase();
  const profile = db.prepare('SELECT owner FROM profiles WHERE username = ?').get(username);
  if (!profile || profile.owner !== owner) throw new HttpError(403, 'Traffic is available only to the profile owner.');
  if (!sqliteProfileIsPro(username)) throw new HttpError(403, 'Traffic analytics are included with Pro.');
  const start = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const daily = db.prepare(`SELECT day, views, clicks FROM traffic_daily WHERE username = ? AND day >= ? AND block_id = '' ORDER BY day`).all(username, start)
    .map((row) => ({ day: String(row.day), views: Number(row.views), clicks: Number(row.clicks) }));
  const links = db.prepare(`SELECT block_id AS blockId, SUM(clicks) AS clicks FROM traffic_daily
    WHERE username = ? AND day >= ? AND block_id != '' GROUP BY block_id ORDER BY clicks DESC LIMIT 100`).all(username, start)
    .map((row) => ({ blockId: String(row.blockId), clicks: Number(row.clicks) }));
  const since = start + 'T00:00:00.000Z';
  const browsers = grouped(db.prepare(`SELECT browser AS label, COUNT(*) AS count FROM traffic_events WHERE username = ? AND created_at >= ? GROUP BY browser ORDER BY count DESC`).all(username, since));
  const devices = grouped(db.prepare(`SELECT device AS label, COUNT(*) AS count FROM traffic_events WHERE username = ? AND created_at >= ? GROUP BY device ORDER BY count DESC`).all(username, since));
  const countries = grouped(db.prepare(`SELECT country AS label, COUNT(*) AS count FROM traffic_events WHERE username = ? AND created_at >= ? AND country IS NOT NULL GROUP BY country ORDER BY count DESC`).all(username, since));
  const views = daily.reduce((total, day) => total + day.views, 0);
  const clicks = daily.reduce((total, day) => total + day.clicks, 0);
  return { handle: username, days, asOf: new Date().toISOString(), daily, links, views, clicks,
    ctr: views ? Math.round(clicks / views * 10_000) / 100 : 0, browsers, devices, countries };
}
