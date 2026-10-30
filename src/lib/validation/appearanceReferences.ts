import type { CreatorAppearance } from '../creatorAppearanceTypes';
import type { CreatorProfile } from '../types';

/**
 * Every styled block and section must still exist. Unlike canvas placements, appearance does not depend on the layout being
 * enabled or on which section holds a block, so a dormant layout keeps its styling and a moved block keeps its look.
 */
export function appearanceReferencesMatchProfile(appearance: CreatorAppearance, profile: Pick<CreatorProfile, 'blocks'> & { pageLayout?: { sections: { id: string }[] } }): boolean {
  const blocks = new Set(profile.blocks.map(block => block.id));
  const sections = new Set((profile.pageLayout?.sections ?? []).map(section => section.id));
  return appearance.blocks.every(entry => blocks.has(entry.blockId)) && appearance.sections.every(entry => sections.has(entry.sectionId));
}
