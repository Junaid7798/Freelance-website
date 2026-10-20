import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getDatabase, dataDirectory } from '../database';
import { HttpError } from '../http';
import { assetIsPublished } from '../publishedAssets';
import type { AssetRepository, StoredImage } from './types';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function imageMime(bytes: Uint8Array): string | null {
  const header = Buffer.from(bytes.subarray(0, 12));
  if (header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (header[0] === 255 && header[1] === 216 && header[2] === 255) return 'image/jpeg';
  if (['GIF87a', 'GIF89a'].includes(header.subarray(0, 6).toString())) return 'image/gif';
  if (header.subarray(0, 4).toString() === 'RIFF' && header.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

async function storeImage(bytes: Uint8Array, owner: string): Promise<string> {
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Choose an image smaller than 5 MB.');
  const mime = imageMime(bytes);
  if (!mime) throw new HttpError(415, 'Upload a JPEG, PNG, WebP or GIF image.');
  const id = randomUUID();
  const directory = path.join(dataDirectory(), 'assets');
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, id);
  await writeFile(file, bytes, { flag: 'wx' });
  try {
    getDatabase().prepare('INSERT INTO assets (id, owner, mime, created_at) VALUES (?, ?, ?, ?)').run(id, owner, mime, new Date().toISOString());
  } catch (error) {
    await unlink(file);
    throw error;
  }
  return `/api/assets/${id}`;
}

async function readImage(id: string, requesterOwner?: string): Promise<StoredImage> {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new HttpError(404, 'Image not found.');
  const asset = getDatabase().prepare('SELECT owner, mime FROM assets WHERE id = ?').get(id);
  if (!asset || typeof asset.mime !== 'string' || typeof asset.owner !== 'string') throw new HttpError(404, 'Image not found.');
  const isPublic = assetIsPublished(id);
  if (!isPublic && asset.owner !== requesterOwner) throw new HttpError(404, 'Image not found.');
  return {
    bytes: new Uint8Array(await readFile(path.join(dataDirectory(), 'assets', id))),
    mime: asset.mime,
    isPublic,
  };
}

export const sqliteAssets: AssetRepository = { storeImage, readImage };
