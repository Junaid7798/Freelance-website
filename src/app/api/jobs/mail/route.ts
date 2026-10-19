import { apiError } from '@/lib/server/http';
import { dataBackend } from '@/lib/server/config';
import { requireJobAuthorization } from '@/lib/server/jobs/authorize';
import { deliverPendingMail } from '@/lib/server/mail/outbox';
import { sendResend } from '@/lib/server/mail/send';

export async function POST(request: Request): Promise<Response> {
  try {
    requireJobAuthorization(request, 'MAIL_JOB_SECRET');
    if (dataBackend() === 'supabase') {
      const { deliverSupabaseMail } = await import('@/lib/server/mail/supabaseOutbox');
      return Response.json({ success: true, ...(await deliverSupabaseMail()) }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const result = await deliverPendingMail(sendResend);
    return Response.json({ success: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return apiError(error); }
}
