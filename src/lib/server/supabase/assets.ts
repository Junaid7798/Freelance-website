import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { accountClient, privilegedDataClient, publicDataClient, verifiedAccount } from '@/lib/auth/server';
import { HttpError, ownerSession } from '../http';
import { MAX_IMAGE_BYTES, imageMime } from '../repositories/sqliteAssets';
import type { AssetRepository, StoredImage } from '../repositories/types';
import { dataPrincipal } from './principal';
import { databaseError } from './results';
import { assetId, assetMetadata, type AssetMetadata } from './assetMetadata';

const BUCKET = 'profile-media';

async function privateAsset(id: string): Promise<AssetMetadata | null> {
  const client = await accountClient();
  const user = await verifiedAccount(client, false);
  if (user && !user.accessAllowed) throw new HttpError(403, 'Confirm your email before opening account media.');
  if (user?.accessAllowed) {
    const { data, error } = await client.rpc('account_get_asset', { p_id: id });
    databaseError(error);
    return assetMetadata(data, id);
  }
  const token = (await cookies()).get('flought_owner')?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const owner = ownerSession(new Request('https://cookie.flought.invalid', { headers: { cookie: 'flought_owner=' + token } })).owner;
  const { data, error } = await privilegedDataClient().rpc('legacy_get_asset', { p_id: id, p_owner_hash: owner });
  databaseError(error);
  return assetMetadata(data, id);
}

async function compensateUpload(metadata: AssetMetadata): Promise<void> {
  const service = privilegedDataClient();
  try {
    const discarded = await service.rpc('discard_failed_asset', { p_id: metadata.id, p_object_path: metadata.objectPath });
    if (discarded.error) { console.error('Media registration cleanup requires attention', { assetId: metadata.id }); return; }
    if (discarded.data !== true) return;
    const removed = await service.storage.from(BUCKET).remove([metadata.objectPath]);
    if (removed.error) console.error('Media cleanup requires attention', { assetId: metadata.id });
  } catch { console.error('Media cleanup could not reach storage', { assetId: metadata.id }); }
}

export const supabaseAssets: AssetRepository = {
  async storeImage(bytes: Uint8Array, owner: string): Promise<string> {
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Choose an image smaller than 5 MB.');
    const mime = imageMime(bytes);
    if (!mime) throw new HttpError(415, 'Upload a JPEG, PNG, WebP or GIF image.');
    const actor = await dataPrincipal(owner);
    const id = randomUUID();
    const args = { p_id: id, p_mime: mime, p_byte_size: bytes.length };
    const registered = actor.userId
      ? await privilegedDataClient().rpc('account_register_asset', { ...args, p_user_id: actor.userId })
      : await actor.client.rpc('legacy_register_asset', { ...args, p_owner_hash: actor.legacyHash || '' });
    databaseError(registered.error);
    const metadata = assetMetadata(registered.data, id);
    if (!metadata) throw new HttpError(503, 'Could not prepare this image upload.');
    try {
      const result = await privilegedDataClient().storage.from(BUCKET).upload(metadata.objectPath, bytes, { contentType: mime, upsert: false });
      if (result.error) throw new Error('Image storage failed.');
    } catch {
      await compensateUpload(metadata);
      throw new HttpError(503, 'Could not upload this image. Please retry.');
    }
    return '/api/assets/' + id;
  },
  async readImage(value: string): Promise<StoredImage> {
    const id = assetId(value);
    const { data, error } = await publicDataClient().rpc('get_public_asset', { p_id: id });
    databaseError(error);
    const published = assetMetadata(data, id);
    const metadata = published || await privateAsset(id);
    if (!metadata) throw new HttpError(404, 'Image not found.');
    const downloaded = await privilegedDataClient().storage.from(BUCKET).download(metadata.objectPath);
    if (downloaded.error || !downloaded.data || downloaded.data.size !== metadata.byteSize) throw new HttpError(404, 'Image not found.');
    return { bytes: new Uint8Array(await downloaded.data.arrayBuffer()), mime: metadata.mime, isPublic: Boolean(published) };
  },
};
