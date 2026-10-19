import { apiError } from '@/lib/server/http';
import { requireJobAuthorization } from '@/lib/server/jobs/authorize';
import { getPublishedProfile } from '@/lib/server/profiles';

export async function GET(request: Request): Promise<Response> {
  try {
    requireJobAuthorization(request, 'HEALTH_READINESS_SECRET');
    await getPublishedProfile('flought-readiness-probe');
    return Response.json({ status: 'ready' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return apiError(error); }
}
