import type { CanvasElement, CanvasPlacement, CreatorCanvas, CreatorCanvasSection } from '../creatorCanvasTypes';
import { isRecord } from '../handles';

const ID = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_SECTIONS = 12;
const MAX_ELEMENTS = 60;
const MAX_PERCENT = 100;
const MIN_PERCENT = 0.1;
const MAX_VERTICAL_PX = 10000;
const MAX_LAYER = 1000;
const MAX_ROTATION = 360;

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every(key => keys.includes(key));
}

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function placement(value: unknown): CanvasPlacement | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['xPercent', 'yPx', 'widthPercent', 'minHeightPx', 'rotation', 'layer'])
    || !bounded(value.xPercent, 0, MAX_PERCENT) || !bounded(value.yPx, 0, MAX_VERTICAL_PX)
    || !bounded(value.widthPercent, MIN_PERCENT, MAX_PERCENT) || value.xPercent + value.widthPercent > MAX_PERCENT
    || !bounded(value.minHeightPx, 1, MAX_VERTICAL_PX)
    || !bounded(value.rotation, -MAX_ROTATION, MAX_ROTATION) || !bounded(value.layer, 0, MAX_LAYER)
    || !Number.isInteger(value.layer)) return undefined;
  return { xPercent: value.xPercent, yPx: value.yPx, widthPercent: value.widthPercent, minHeightPx: value.minHeightPx, rotation: value.rotation, layer: value.layer };
}

function element(value: unknown): CanvasElement | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['blockId', 'desktop', 'mobile']) || typeof value.blockId !== 'string' || !ID.test(value.blockId)) return undefined;
  const desktop = placement(value.desktop);
  if (!desktop) return undefined;
  const mobile = value.mobile === undefined ? undefined : placement(value.mobile);
  if (value.mobile !== undefined && !mobile) return undefined;
  return { blockId: value.blockId, desktop, ...(mobile ? { mobile } : {}) };
}

export function validateCreatorCanvas(value: unknown): CreatorCanvas | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'sections']) || value.version !== 1 || !Array.isArray(value.sections) || value.sections.length > MAX_SECTIONS) return undefined;
  const sections: CreatorCanvasSection[] = [];
  const sectionIds = new Set<string>();
  const blockIds = new Set<string>();
  for (const input of value.sections) {
    if (!isRecord(input) || !hasOnlyKeys(input, ['sectionId', 'elements']) || typeof input.sectionId !== 'string' || !ID.test(input.sectionId)
      || sectionIds.has(input.sectionId) || !Array.isArray(input.elements)) return undefined;
    sectionIds.add(input.sectionId);
    const elements: CanvasElement[] = [];
    for (const item of input.elements) {
      const clean = element(item);
      if (!clean || blockIds.has(clean.blockId) || blockIds.size >= MAX_ELEMENTS) return undefined;
      blockIds.add(clean.blockId);
      elements.push(clean);
    }
    sections.push({ sectionId: input.sectionId, elements });
  }
  return { version: 1, sections };
}
