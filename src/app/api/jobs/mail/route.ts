import { apiError } from '@/lib/server/http';
import { dataBackend } from '@/lib/server/config';
import { requireJobAuthorization } from '@/lib/server/jobs/authorize';
import { deliverPendingMail } from '@/lib/server/mail/outbox';
import { sendResend } from '@/lib/server/mail/send';

export async function POST(request: Request): Promise<Response> {
  try {
    requireJobAuthorization(request, 'MAIL_JOB_SECRET');
    if (dataBackend() === 'supabase') {
      const { deliverRenewalReminders, deliverSupabaseMail } = await import('@/lib/server/mail/supabaseOutbox');
      // Renewal reminders run in the same job so one scheduler entry covers both. A fault in one never starves the other.
      const [notices, renewals] = await Promise.allSettled([deliverSupabaseMail(), deliverRenewalReminders()]);
      if (notices.status === 'rejected') throw notices.reason;
      if (renewals.status === 'rejected') throw renewals.reason;
      return Response.json({ success: true, ...notices.value, renewalReminders: renewals.value }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const result = await deliverPendingMail(sendResend);
    return Response.json({ success: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
