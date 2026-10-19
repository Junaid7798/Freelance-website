import { isRecord, normalizeHandle } from '../handles';

export type TrafficKind = 'page_view' | 'link_click';
export interface TrafficInput { kind: TrafficKind; handle: string; blockId?: string; deliveryKey: string }
const DELIVERY_KEY = /^[a-zA-Z0-9_-]{16,128}$/;
const BLOCK_ID = /^[a-zA-Z0-9_.:-]{1,100}$/;

export function parseTrafficInput(value: unknown): TrafficInput {
  if (!isRecord(value) || Object.keys(value).some(key => !['kind', 'handle', 'blockId', 'deliveryKey'].includes(key))) throw new Error('Send only traffic delivery metadata.');
  const handle = normalizeHandle(value.handle);
  if (!handle || value.handle !== handle || !['page_view', 'link_click'].includes(String(value.kind))
    || typeof value.deliveryKey !== 'string' || !DELIVERY_KEY.test(value.deliveryKey)) throw new Error('Invalid traffic delivery metadata.');
  if (value.kind === 'page_view' && value.blockId !== undefined) throw new Error('Page views cannot contain a block ID.');
  if (value.kind === 'link_click' && (typeof value.blockId !== 'string' || !BLOCK_ID.test(value.blockId))) throw new Error('A valid clickable block ID is required.');
  return { kind: value.kind as TrafficKind, handle, deliveryKey: value.deliveryKey,
    ...(value.kind === 'link_click' ? { blockId: String(value.blockId) } : {}) };
}
