import { normalizeHandle } from '../../src/lib/handles';
import { getDatabase } from '../../src/lib/server/database';
import { HttpError } from '../../src/lib/server/http';

export function grantProfilePro(handle: string, notifyEmail?: string): void {
  const username = normalizeHandle(handle);
  if (!username) throw new HttpError(400, 'Choose a valid profile handle.');
  getDatabase().prepare(`INSERT INTO entitlements (username, tier, status, source, ends_at, notify_email) VALUES (?, 'pro', 'active', 'dodo', null, ?)
    ON CONFLICT(username) DO UPDATE SET tier = 'pro', status = 'active', source = 'dodo', ends_at = null, notify_email = excluded.notify_email`)
    .run(username, notifyEmail || null);
}
