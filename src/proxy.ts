import { NextResponse, type NextRequest } from 'next/server';
import { isReservedHandle, normalizeHandle } from '@/lib/handles';
import { getPublishedProfile } from '@/lib/server/profiles';

// The profile page streams behind a Suspense boundary (Cache Components), so its notFound() cannot change
// the 200 status that is already sent. Decide here, before rendering starts, and serve a real 404 for
// handles without a published page. Published handles pass through to the page untouched.
export const config = { matcher: '/:handle' };

const MALFORMED_TARGET = '/unpublished/unpublished';

function decodeSegment(segment: string): string | null {
  try { return decodeURIComponent(segment); }
  catch { return null; }
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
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
