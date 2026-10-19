import { HttpError } from '../http';

export type DataObject = Record<string, unknown>;
export function object(value: unknown): DataObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(502, 'The payment provider returned an invalid response.');
  return value as DataObject;
}
export function string(value: unknown): string {
  if (typeof value !== 'string' || !value || value.length > 500) throw new HttpError(502, 'The payment provider returned an invalid response.');
  return value;
}
export function optionalString(value: unknown): string | null { return value === null || value === undefined ? null : string(value); }
export function date(value: unknown): string {
  const result = string(value);
  if (!Number.isFinite(Date.parse(result))) throw new HttpError(502, 'The payment provider returned an invalid date.');
  return new Date(result).toISOString();
}
export async function boundedBody(response: Response | Request, maximum: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new HttpError(400, 'A payment request body is required.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) return Buffer.concat(chunks).toString('utf8');
    size += chunk.value.byteLength;
    if (size > maximum) { await reader.cancel(); throw new HttpError(413, 'The payment payload is too large.'); }
    chunks.push(chunk.value);
  }
}
