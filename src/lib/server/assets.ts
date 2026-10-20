import { selectRepositories } from './repositories/select';
import type { StoredImage } from './repositories/types';

export { imageMime, MAX_IMAGE_BYTES } from './repositories/sqliteAssets';

export async function storeImage(bytes: Uint8Array, owner: string): Promise<string> {
  return selectRepositories().assets.storeImage(bytes, owner);
}

export async function readImage(id: string, requesterOwner?: string): Promise<StoredImage> {
  return selectRepositories().assets.readImage(id, requesterOwner);
}
