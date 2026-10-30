import { isRecord } from '@/lib/handles';
import { dataBackend } from '@/lib/server/config';
import { HttpError, assertTrackOrigin, requestCountry } from '@/lib/server/http';
import { acceptTraffic } from '@/lib/server/analytics/ingest';
import { localTrafficStore } from '@/lib/server/analytics/local';
import { parseTrafficInput } from '@/lib/analytics/event';
import { analyticsStore } from '@/lib/server/analytics/store';
import { legacyTrafficAcknowledgement } from '@/lib/server/analytics/legacy';
import { readMeasurementJson } from '@/lib/server/analytics/request';

export async function POST(request: Request): Promise<Response> {
  try {
    assertTrackOrigin(request);
    const input = await readMeasurementJson(request);
    if (!isRecord(input)) throw new HttpError(400, 'Send an event object.');
    if (dataBackend() !== 'supabase') {
      try { parseTrafficInput(input); }
      catch {
        return Response.json(legacyTrafficAcknowledgement(input, request), { status: 202, headers: { 'Cache-Control': 'no-store' } });
      }
      const receipt = await acceptTraffic(input, localTrafficStore(request));
      return Response.json({ success: true, persisted: true, sample: false, ...receipt }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
    }
    // Collection is off: acknowledge without recording so visitors' browsers do not log a failed request on every page view.
    if (process.env.FLOUGHT_ANALYTICS_ENABLED !== 'true') return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    const store = analyticsStore(true);
    const receipt = await acceptTraffic(input, {
      published: (handle) => store.call('get_published_profile', { p_handle: handle }),
      ingest: async (event) => {
        const agent = request.headers.get('user-agent') || '';
        const data = await store.call('ingest_traffic_event', { p_handle: event.handle, p_kind: event.kind,
          p_block_id: event.blockId || null, p_delivery_key: event.deliveryKey, p_country: requestCountry(request),
          p_device: /ipad|tablet/i.test(agent) ? 'tablet' : /mobile|iphone|android/i.test(agent) ? 'phone' : 'desktop',
          p_browser: /instagram/i.test(agent) ? 'instagram' : /tiktok|musical_ly/i.test(agent) ? 'tiktok' : /fban|fbav/i.test(agent) ? 'facebook' : 'browser' });
        if (!isRecord(data) || data.accepted !== true || typeof data.duplicate !== 'boolean') throw new HttpError(503, 'Traffic delivery could not be confirmed.');
        return { accepted: true, duplicate: data.duplicate };
      },
    });
    return Response.json({ success: true, persisted: true, ...receipt }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
  } catch (error: unknown) {
    return Response.json({ success: false, error: error instanceof HttpError ? error.message : 'Traffic could not be accepted.' }, {
      status: error instanceof HttpError ? error.status : 503, headers: { 'Cache-Control': 'no-store' },
    });
  }
}
