import type { ProfileBlock } from '../types';
import { validateBlocks } from '../validation/blocks';
import { isSafeUrl } from '../urlSafety';
import { isBlockConfigured, normalizeBlockInput } from './blockConfiguration';
import type { TemplateBlockInput, TemplateDefinition, TemplateSetupField, TemplateStarterInput } from './types';

const MAX_STARTER_LINKS = 15;
const MAX_STARTER_NEWSLETTERS = 1;
const LINK_TYPES = new Set<ProfileBlock['type']>(['link', 'bento_card']);

function allowedInput(key: string, fields: TemplateSetupField[], input: TemplateStarterInput): TemplateBlockInput {
  const result: TemplateBlockInput = {};
  for (const field of fields) {
    if ((field.blockKey || field.key) !== key) continue;
    const property = field.property || 'url';
    const supplied = input.blockValues?.[key]?.[property];
    const legacy = property === 'url' ? input.linkUrls?.[key] : undefined;
    const value = supplied ?? (legacy && isSafeUrl(legacy) ? legacy : undefined);
    if (typeof value === 'string') result[property] = value;
  }
  return result;
}

export function setupInputFromFields(fields: TemplateSetupField[], values: Record<string, string>): Record<string, TemplateBlockInput> {
  const result: Record<string, TemplateBlockInput> = {};
  for (const field of fields) {
    const key = field.blockKey || field.key;
    const current = result[key] || {};
    current[field.property || 'url'] = values[field.key] || '';
    result[key] = current;
  }
  return result;
}

export function setupFieldError(field: TemplateSetupField, value: string): string {
  try {
    normalizeBlockInput({ id: 'setup', type: 'link', title: '', isActive: false, sortOrder: 0 }, { [field.property || 'url']: value });
    return '';
  } catch (failure) { return failure instanceof Error ? failure.message : 'Fix or clear this field.'; }
}

function activateHeadings(blocks: ProfileBlock[], definition: TemplateDefinition): ProfileBlock[] {
  return blocks.map((block, index) => {
    if (block.type !== 'header_text' || block.isActive) return block;
    const key = definition.starterBlocks[index].key;
    const editable = definition.quickStartFields.some(field => (field.blockKey || field.key) === key);
    if (editable) return block;
    const nextHeading = blocks.findIndex((candidate, position) => position > index && candidate.type === 'header_text');
    const children = blocks.slice(index + 1, nextHeading < 0 ? blocks.length : nextHeading);
    return { ...block, isActive: children.some(child => child.isActive) };
  });
}

export function configureStarterBlocks(definition: TemplateDefinition, input: TemplateStarterInput): ProfileBlock[] {
  let links = 0;
  let newsletters = 0;
  const blocks = definition.starterBlocks.map((shape, index): ProfileBlock => {
    const values = allowedInput(shape.key, definition.quickStartFields, input);
    const safe: ProfileBlock = {
      id: crypto.randomUUID(), type: shape.type, title: shape.title, subtitle: shape.type === 'header_text' ? '' : shape.subtitle,
      isActive: false, sortOrder: index, isSpotlight: shape.isSpotlight,
      metadata: shape.metadata?.colSpan ? { colSpan: shape.metadata.colSpan } : undefined,
    };
    const configured = normalizeBlockInput(safe, values);
    if (LINK_TYPES.has(configured.type)) links += 1;
    if (configured.type === 'lead_capture') newsletters += 1;
    if (links > MAX_STARTER_LINKS || newsletters > MAX_STARTER_NEWSLETTERS) throw new Error('This starter exceeds the Free page content limit.');
    return { ...configured, isActive: isBlockConfigured(configured) };
  });
  return validateBlocks(activateHeadings(blocks, definition)).map(block => ({
    ...block, destinationUrl: block.destinationUrl || undefined, thumbnailUrl: block.thumbnailUrl || undefined,
    subtitle: block.subtitle || undefined, metadata: Object.keys(block.metadata || {}).length ? block.metadata : undefined,
  }));
}
