import { apiError, assertTrackOrigin, clientAddress, HttpError } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { readMeasurementJson } from '@/lib/server/analytics/request';
import { parseFunnelBody } from '@/lib/funnel';
import { recordFunnel } from '@/lib/server/funnel';

// Browser-reported funnel steps. Counters only: nothing about the visitor is read or stored. Server-only steps
// (signup, publish, checkout, payment, waitlist) are rejected here because the server writes them itself.
export async function POST(request: Request): Promise<Response> {
  try {
    assertTrackOrigin(request);
    await assertRateLimit('funnel:' + clientAddress(request), 120, 10 * 60 * 1000);
    const body = parseFunnelBody(await readMeasurementJson(request));
    if (!body.ok) throw new HttpError(400, 'Send a funnel step.');
    recordFunnel(body.step, body.audience);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
