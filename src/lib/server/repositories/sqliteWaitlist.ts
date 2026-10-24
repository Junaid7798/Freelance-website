import { randomUUID } from 'node:crypto';
import { getDatabase } from '../database';
import { HttpError } from '../http';
import { WAITLIST_MESSAGES, type WaitlistInput } from '../../waitlist';
import type { WaitlistRepository } from './types';

// Mirrors public.capture_waitlist: a repeated address is accepted without a trace, a handle belongs to
// one address, and a handle a profile already uses cannot be reserved.
async function captureWaitlist(input: WaitlistInput): Promise<void> {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db.prepare('SELECT id, handle_reservation FROM waitlist WHERE email = ?').get(input.email);
    if (input.handle && existing?.handle_reservation !== input.handle) {
      const held = db.prepare('SELECT 1 AS found FROM waitlist WHERE handle_reservation = ? UNION ALL SELECT 1 FROM profiles WHERE username = ?').get(input.handle, input.handle);
      if (held) throw new HttpError(409, WAITLIST_MESSAGES.taken);
    }
    if (existing) {
      if (input.handle && !existing.handle_reservation) db.prepare('UPDATE waitlist SET handle_reservation = ? WHERE id = ?').run(input.handle, existing.id);
    } else {
      db.prepare('INSERT INTO waitlist (id, email, audience, handle_reservation, source, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(randomUUID(), input.email, input.audience, input.handle, input.source, new Date().toISOString());
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export const sqliteWaitlist: WaitlistRepository = { captureWaitlist };
