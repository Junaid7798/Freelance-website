import type { SupabaseClient } from '@supabase/supabase-js';
import { privilegedDataClient } from '../../auth/server';
import type { Database } from '../supabase/databaseTypes';
import { siteOrigin } from '../config';
import { databaseError } from '../supabase/results';
import type { MailSender } from './outbox';
import { parseRenewalReminders, renewalReminderMessage } from './renewalReminder';
import { sendResend } from './send';

interface ClaimedNotice { id: string; recipient: string; leadId: string }
export interface MailDeps { client?: SupabaseClient<Database>; send?: MailSender; siteOrigin?: () => string }

function notices(value: unknown): ClaimedNotice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.recipient !== 'string' || typeof row.leadId !== 'string') return [];
    return [{ id: row.id, recipient: row.recipient, leadId: row.leadId }];
  });
}

export async function deliverSupabaseMail(deps: MailDeps = {}): Promise<{ sent: number; failed: number }> {
  const client = deps.client ?? privilegedDataClient();
  const send = deps.send ?? sendResend;
  const claimed = await client.rpc('claim_mail_notices', {});
  databaseError(claimed.error);
  let sent = 0;
  let failed = 0;
  for (const notice of notices(claimed.data)) {
    try {
      const providerId = await send({ to: notice.recipient, idempotencyKey: notice.leadId });
      const done = await client.rpc('complete_mail_notice', { p_id: notice.id, p_provider_id: providerId, p_error: null });
      databaseError(done.error);
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The notice could not be sent.';
      const done = await client.rpc('complete_mail_notice', { p_id: notice.id, p_provider_id: null, p_error: message });
      databaseError(done.error);
      failed += 1;
    }
  }
  return { sent, failed };
}

/**
 * Queues reminders for annual renewals due within seven days, then sends what is due. Rerunning is safe:
 * the database queues one reminder per renewal date, claims each row once, and the sender's idempotency
 * key is the row id.
 */
export async function deliverRenewalReminders(deps: MailDeps = {}): Promise<{ queued: number; sent: number; failed: number }> {
  const client = deps.client ?? privilegedDataClient();
  const send = deps.send ?? sendResend;
  const queue = await client.rpc('queue_renewal_reminders', { p_lead_days: 7 });
  databaseError(queue.error);
  const queued = queue.data && typeof queue.data === 'object' && !Array.isArray(queue.data) && typeof queue.data.queued === 'number' ? queue.data.queued : 0;
  const claimed = await client.rpc('claim_renewal_reminders', {});
  databaseError(claimed.error);
  let sent = 0;
  let failed = 0;
  for (const reminder of parseRenewalReminders(claimed.data)) {
    try {
      const origin = deps.siteOrigin ? deps.siteOrigin() : siteOrigin();
      const providerId = await send(renewalReminderMessage(reminder, origin));
      const done = await client.rpc('complete_mail_notice', { p_id: reminder.id, p_provider_id: providerId, p_error: null });
      databaseError(done.error);
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The reminder could not be sent.';
      const done = await client.rpc('complete_mail_notice', { p_id: reminder.id, p_provider_id: null, p_error: message });
      databaseError(done.error);
      failed += 1;
    }
  }
  return { queued, sent, failed };
}
