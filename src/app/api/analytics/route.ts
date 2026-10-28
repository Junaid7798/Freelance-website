import { readTraffic } from '@/lib/server/analytics/read';
import { HttpError } from '@/lib/server/http';
import { getPublishedProfile } from '@/lib/server/profiles';
import { buildProductReport } from '@/lib/analytics/products';

export async function GET(request: Request): Promise<Response> {
  try {
    const query = new URL(request.url).searchParams;
    const summary = await readTraffic(query.get('handle') || '', Number(query.get('days') || '7'), request);
    const published = await getPublishedProfile(summary.handle);
    const products = buildProductReport(published, summary);
    return Response.json({ summary, products }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    return Response.json({ error: error instanceof HttpError ? error.message : 'Traffic could not be loaded.' }, {
      status: error instanceof HttpError ? error.status : 503, headers: { 'Cache-Control': 'private, no-store' },
    });
  }
}
