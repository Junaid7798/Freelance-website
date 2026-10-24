import { randomUUID } from 'node:crypto';
import { normalizeHandle } from '../../handles';
import { getDatabase } from '../database';
import { freeSubscriberCap, notificationEmail, sqliteProfileIsPro } from '../entitlements';
import { HttpError } from '../http';
import type { Subscriber, SubscriberRepository } from './types';

async function captureSubscriber(handle: string, address: string): Promise<void> {
  const username = normalizeHandle(handle);
  const email = address.trim().toLowerCase();
  if (!username || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const profile = db.prepare('SELECT published FROM profiles WHERE username = ?').get(username);
    if (!profile?.published) throw new HttpError(404, 'This preview is not collecting subscribers yet.');
    const existing = db.prepare('SELECT id FROM leads WHERE username = ? AND email = ?').get(username, email);
    if (existing) { db.exec('COMMIT'); return; }
    const total = Number(db.prepare('SELECT COUNT(*) AS total FROM leads WHERE username = ?').get(username)?.total || 0);
    const cap = freeSubscriberCap();
    if (!sqliteProfileIsPro(username) && total >= cap) {
      throw new HttpError(403, cap === 5 ? 'This page is not collecting more addresses.' : 'This Free profile has reached its subscriber limit.');
    }
    const leadId = randomUUID();
    db.prepare('INSERT INTO leads (id, username, email, captured_at) VALUES (?, ?, ?, ?)').run(leadId, username, email, new Date().toISOString());
    const recipient = notificationEmail(username);
    if (recipient) {
      const now = new Date().toISOString();
      db.prepare(`INSERT INTO mail_outbox (id, username, lead_id, recipient, status, attempts, next_attempt_at, created_at)
        VALUES (?, ?, ?, ?, 'pending', 0, ?, ?)`).run(randomUUID(), username, leadId, recipient, now, now);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

async function readSubscribers(handle: string, owner: string): Promise<Subscriber[]> {
  const username = normalizeHandle(handle);
  if (!username) throw new HttpError(400, 'Choose a valid profile.');
  const db = getDatabase();
  const profile = db.prepare('SELECT owner FROM profiles WHERE username = ?').get(username);
  if (!profile || profile.owner !== owner) throw new HttpError(403, 'Only the profile owner can export subscribers.');
  return db.prepare('SELECT id, username, email, captured_at FROM leads WHERE username = ? ORDER BY captured_at DESC').all(username).map((row) => ({
    id: String(row.id), username: String(row.username), email: String(row.email), capturedAt: String(row.captured_at),
  }));
}

export const sqliteSubscribers: SubscriberRepository = { captureSubscriber, readSubscribers };
