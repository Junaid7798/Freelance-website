import { apiError, assertSameOrigin, clientAddress, HttpError, ownerSession, privateJson } from '@/lib/server/http';
import { assertRateLimit } from '@/lib/server/limits';
import { MAX_IMAGE_BYTES, storeImage } from '@/lib/server/assets';
import { requestOwner } from '@/lib/auth/identity';
import { assertWritesEnabled } from '@/lib/server/config';


export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    assertWritesEnabled();
    await assertRateLimit('upload:' + clientAddress(request), 30, 10 * 60 * 1000);
    const type = request.headers.get('content-type') || '';
    if (!type.startsWith('multipart/form-data;')) throw new HttpError(415, 'Choose an image to upload.');
    const maximum = MAX_IMAGE_BYTES + 16_384;
    const reader = request.body?.getReader();
    if (!reader) throw new HttpError(400, 'Choose an image to upload.');
    const parts: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > maximum) { await reader.cancel(); throw new HttpError(413, 'Choose an image smaller than 5 MB.'); }
      parts.push(part.value);
    }
    const body = await new Response(new Uint8Array(Buffer.concat(parts)).buffer, { headers: { 'Content-Type': type } }).formData();
    const file = body.get('image');
    if (!(file instanceof File)) throw new HttpError(400, 'Choose an image to upload.');
    const session = ownerSession(request);
    const owner = await requestOwner(request, session.owner);
    const url = await storeImage(new Uint8Array(await file.arrayBuffer()), owner);
    return privateJson({ url }, request, owner.startsWith('account:') ? undefined : session.token, 201);
  } catch (error) { return apiError(error); }
}
