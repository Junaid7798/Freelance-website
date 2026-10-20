import { apiError, assertTrackOrigin, clientAddress, HttpError } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { readMeasurementJson } from '@/lib/server/analytics/request';
import { logVitalsEvent, parseVitalsBody, vitalsDeviceClass, vitalsSampleAccepted } from '@/lib/server/analytics/vitals';

export async function POST(request: Request): Promise<Response> {
  try {
    assertTrackOrigin(request);
    await assertRateLimit('vitals:' + clientAddress(request), 120, 10 * 60 * 1000);
    const input = await readMeasurementJson(request);
    const pathname = new URL(request.url).pathname;
    const requestHost = request.headers.get('host')?.split(':')[0]?.trim().toLowerCase() || '';
    const payload = parseVitalsBody(input, pathname, requestHost);
    if (!vitalsSampleAccepted(payload.deliveryKey)) {
      return Response.json({ accepted: false, sampled: false }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
    }
    logVitalsEvent(payload, vitalsDeviceClass(request.headers.get('user-agent') || ''));
    return Response.json({ accepted: true, sampled: true }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Error && !(error instanceof HttpError)) {
      return Response.json({ error: error.message }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }
    return apiError(error);
  }
}
