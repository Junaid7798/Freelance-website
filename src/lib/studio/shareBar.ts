import { normalizeHandle } from '@/lib/handles';

export const SHARE_HOST = 'flought.com';

export interface StudioShareModel {
  /** True once the page has been published and has a live address. */
  live: boolean;
  /** The handle the address is built from: the live one when published, otherwise the one the page will get. */
  handle: string;
  /** Short state line: "Live", "Live · unpublished edits" or "Not published yet". */
  label: string;
  /** The address as shown to people, for example flought.com/maya, or a prompt when there is no handle yet. */
  address: string;
  /** Path to open and copy once live. Empty before the first publish. */
  path: string;
}

export function studioShareModel(input: { published: boolean; liveHandle: string; draftHandle: unknown; dirty: boolean }): StudioShareModel {
  const liveHandle = normalizeHandle(input.liveHandle);
  if (input.published && liveHandle) {
    return { live: true, handle: liveHandle, label: input.dirty ? 'Live · unpublished edits' : 'Live', address: `${SHARE_HOST}/${liveHandle}`, path: `/${liveHandle}` };
  }
  const handle = normalizeHandle(input.draftHandle) || '';
  return { live: false, handle, label: 'Not published yet', address: handle ? `${SHARE_HOST}/${handle}` : 'Add your handle in Settings', path: '' };
}
