import { isRecord } from '../../handles';
import { HttpError } from '../http';

export interface AssetMetadata { id: string; objectPath: string; mime: string; byteSize: number }
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function assetId(value: string): string {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)) throw new HttpError(404, 'Image not found.');
  return value.toLowerCase();
}

export function assetMetadata(value: unknown, expectedId: string): AssetMetadata | null {
  if (value === null) return null;
  if (!isRecord(value) || value.id !== expectedId || value.objectPath !== 'assets/' + expectedId
    || typeof value.mime !== 'string' || !MIME_TYPES.has(value.mime) || !Number.isSafeInteger(value.byteSize)
    || Number(value.byteSize) < 1 || Number(value.byteSize) > 5 * 1024 * 1024) throw new HttpError(503, 'The image record could not be read.');
  return { id: expectedId, objectPath: String(value.objectPath), mime: value.mime, byteSize: Number(value.byteSize) };
}
