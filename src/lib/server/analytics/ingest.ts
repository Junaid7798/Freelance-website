import { isRecord } from '../../handles';
import { isSafeUrl } from '../../urlSafety';
import { isBlockActive } from '../../scheduleRules';
import type { ProfileBlock } from '../../blockTypes';
import { parseTrafficInput, type TrafficInput } from '../../analytics/event';
import { HttpError } from '../http';

export interface TrafficReceipt { accepted: boolean; duplicate: boolean }
export interface TrafficStore {
  published(handle: string): Promise<unknown>;
  ingest(input: TrafficInput): Promise<TrafficReceipt>;
}

export async function acceptTraffic(value: unknown, store: TrafficStore): Promise<TrafficReceipt> {
  let input: TrafficInput;
  try { input = parseTrafficInput(value); }
  catch { throw new HttpError(400, 'Invalid traffic delivery metadata.'); }
  const profile = await store.published(input.handle);
  if (!isRecord(profile) || !Array.isArray(profile.blocks)) throw new HttpError(404, 'Published profile not found.');
  if (input.kind === 'page_view') return store.ingest(input);
  const block: unknown = profile.blocks.find((item: unknown) => isRecord(item) && item.id === input.blockId);
  if (!isRecord(block) || !['link', 'bento_card', 'tour_date'].includes(String(block.type))
    || !isBlockActive(block as unknown as ProfileBlock, Date.now()) || !isSafeUrl(block.destinationUrl)) {
    throw new HttpError(400, 'This block is not currently a published clickable link.');
  }
  return store.ingest(input);
}
