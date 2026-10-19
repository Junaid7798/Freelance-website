import { HttpError } from '../http';

const MAX_BODY_BYTES = 4096;

export async function readMeasurementJson(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Send JSON.');
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) throw new HttpError(413, 'This measurement request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'Send a measurement request.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new HttpError(413, 'This measurement request is too large.'); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch (error: unknown) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Invalid measurement JSON.');
  } finally { reader.releaseLock(); }
}
