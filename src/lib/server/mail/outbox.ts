import { getDatabase } from '../database';
import { mailEligible } from '../entitlements';

export interface MailMessage { to: string; idempotencyKey: string; subject?: string; text?: string; html?: string }
export type MailSender = (message: MailMessage) => Promise<string>;

export async function deliverPendingMail(send: MailSender): Promise<{ sent: number; failed: number }> {
  const db = getDatabase();
  const now = new Date().toISOString();
  const jobs = db.prepare(`SELECT id, username, lead_id, recipient, attempts FROM mail_outbox
    WHERE status = 'pending' AND next_attempt_at <= ? ORDER BY created_at LIMIT 10`).all(now);
  let sent = 0;
  let failed = 0;
  for (const job of jobs) {
    const id = String(job.id);
    if (!mailEligible(String(job.username))) {
      db.prepare(`UPDATE mail_outbox SET status = 'skipped', last_error = 'Pro notice is not active.' WHERE id = ? AND status = 'pending'`).run(id);
      continue;
    }
    const claimed = db.prepare(`UPDATE mail_outbox SET status = 'sending' WHERE id = ? AND status = 'pending'`).run(id);
    if (claimed.changes !== 1) continue;
    try {
      const providerId = await send({ to: String(job.recipient), idempotencyKey: String(job.lead_id) });
      db.prepare(`UPDATE mail_outbox SET status = 'sent', provider_id = ? WHERE id = ?`).run(providerId.slice(0, 200), id);
      sent += 1;
    } catch (error) {
      const attempts = Number(job.attempts) + 1;
      const status = attempts >= 5 ? 'exhausted' : 'pending';
      const next = new Date(Date.now() + attempts * 60_000).toISOString();
      const message = error instanceof Error ? error.message : 'The notice could not be sent.';
      db.prepare(`UPDATE mail_outbox SET status = ?, attempts = ?, next_attempt_at = ?, last_error = ? WHERE id = ?`)
        .run(status, attempts, next, message.slice(0, 200), id);
      failed += 1;
    }
  }
  return { sent, failed };
}
