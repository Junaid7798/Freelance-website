import { apiError, ownerSession } from '@/lib/server/http';
import { readImage } from '@/lib/server/assets';
import { requestOwner } from '@/lib/auth/identity';


export async function GET(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const image = await readImage((await context.params).id, owner);
    return new Response(new Uint8Array(image.bytes).buffer, { headers: { 'Content-Type': image.mime, 'Cache-Control': image.isPublic === false ? 'private, no-store' : 'public, max-age=31536000, immutable', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
  } catch (error) { return apiError(error); }
}
