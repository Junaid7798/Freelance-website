import { readTraffic } from '@/lib/server/analytics/read';
import { HttpError } from '@/lib/server/http';

export async function GET(request: Request): Promise<Response> {
  try {
    const query = new URL(request.url).searchParams;
    const summary = await readTraffic(query.get('handle') || '', Number(query.get('days') || '7'), request);
    return Response.json({ summary }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    return Response.json({ error: error instanceof HttpError ? error.message : 'Traffic could not be loaded.' }, {
      status: error instanceof HttpError ? error.status : 503, headers: { 'Cache-Control': 'private, no-store' },
    });
  }
}
