import { privilegedDataClient } from '../../auth/server';
import { databaseError } from '../supabase/results';
import { sendResend } from './send';

interface ClaimedNotice { id: string; recipient: string; leadId: string }

function notices(value: unknown): ClaimedNotice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.recipient !== 'string' || typeof row.leadId !== 'string') return [];
    return [{ id: row.id, recipient: row.recipient, leadId: row.leadId }];
  });
}

export async function deliverSupabaseMail(): Promise<{ sent: number; failed: number }> {
  const client = privilegedDataClient();
  const claimed = await client.rpc('claim_mail_notices', {});
  databaseError(claimed.error);
  let sent = 0;
  let failed = 0;
  for (const notice of notices(claimed.data)) {
    try {
      const providerId = await sendResend({ to: notice.recipient, idempotencyKey: notice.leadId });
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
