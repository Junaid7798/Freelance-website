import { apiError } from '@/lib/server/http';
import { readImage } from '@/lib/server/assets';


export async function GET(_request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const image = await readImage((await context.params).id);
    return new Response(new Uint8Array(image.bytes).buffer, { headers: { 'Content-Type': image.mime, 'Cache-Control': image.isPublic === false ? 'private, no-store' : 'public, max-age=31536000, immutable', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
  } catch (error) { return apiError(error); }
}
