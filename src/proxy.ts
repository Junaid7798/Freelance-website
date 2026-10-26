import { NextResponse, type NextRequest } from 'next/server';
import { isReservedHandle, normalizeHandle } from '@/lib/handles';
import { getPublishedProfile } from '@/lib/server/profiles';
import { resolvePublicHost } from '@/lib/server/domains';

// The profile page streams behind a Suspense boundary (Cache Components), so its notFound() cannot change
// the 200 status that is already sent. Decide here, before rendering starts, and serve a real 404 for
// handles without a published page. Published handles pass through to the page untouched.
//
// The root is matched too, so the landing page can stay static: the app's own hosts pass straight through
// with no lookup, and a custom domain is rewritten here to its connected profile (or to the not-connected page, which is a prerendered 404).
export const config = { matcher: ['/', '/:handle'] };

const MALFORMED_TARGET = '/unpublished/unpublished';
const NOT_CONNECTED_TARGET = '/domain/not-connected';

function decodeSegment(segment: string): string | null {
  try { return decodeURIComponent(segment); }
  catch { return null; }
}

async function routeRoot(request: NextRequest): Promise<NextResponse> {
  const headers = request.headers;
  const target = request.nextUrl.clone();
  try {
    const resolved = await resolvePublicHost(headers.get('host') || '', headers.get('x-forwarded-host'), Boolean(headers.get('cf-ray') || headers.get('cf-connecting-ip')));
    if (resolved.kind === 'app') return NextResponse.next();
    target.pathname = resolved.kind === 'profile' ? `/${resolved.username}` : NOT_CONNECTED_TARGET;
    return NextResponse.rewrite(target);
  } catch {
    return new NextResponse('This address is temporarily unavailable. Please try again shortly.', { status: 503, headers: { 'Retry-After': '30', 'Cache-Control': 'no-store' } });
  }
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (request.nextUrl.pathname === '/') return routeRoot(request);
  const pathname = request.nextUrl.pathname.replace(/\/+$/, '');
  const segment = decodeSegment(pathname.slice(1));
  const target = request.nextUrl.clone();
  target.pathname = MALFORMED_TARGET;
  if (segment === null) return NextResponse.rewrite(target);
  // Application routes and static files that share the single-segment namespace are never profiles.
  if (!segment || segment.startsWith('_next') || isReservedHandle(segment)) return NextResponse.next();
  const handle = normalizeHandle(segment);
  if (handle) {
    try { if (await getPublishedProfile(handle)) return NextResponse.next(); }
    catch { return NextResponse.next(); }
  }
  target.pathname = `${pathname}/unpublished`;
  return NextResponse.rewrite(target);
}
