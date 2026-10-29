import type { ProfileBlock } from '../types';

const STRUCTURE_KEYS = ['section', 'span', 'layout'] as const;

/**
 * A retyped block is rebuilt from a draft, which carries no placement metadata. Keep the section, grid span and shape of the block it
 * replaces so a retype never moves content to the first section (and, in a freeform layout, never relocates its saved position).
 */
export function keepBlockStructure(previous: ProfileBlock, next: ProfileBlock): ProfileBlock {
  const kept = STRUCTURE_KEYS.filter(key => previous.metadata?.[key] !== undefined && next.metadata?.[key] === undefined);
  if (!kept.length) return next;
  return { ...next, metadata: { ...next.metadata, ...Object.fromEntries(kept.map(key => [key, previous.metadata![key]])) } };
}
