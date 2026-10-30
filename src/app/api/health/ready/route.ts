import { apiError } from '@/lib/server/http';
import { requireJobAuthorization } from '@/lib/server/jobs/authorize';
import { readinessChecks } from '@/lib/server/health/readiness';

export async function GET(request: Request): Promise<Response> {
  try {
    requireJobAuthorization(request, 'HEALTH_READINESS_SECRET');
    const checks = await readinessChecks();
    const ready = checks.database && checks.billingConfig && checks.mailConfig && checks.builderLayout;
    return Response.json({ status: ready ? 'ready' : 'degraded', checks }, {
      status: ready ? 200 : 503,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) { return apiError(error); }
}
