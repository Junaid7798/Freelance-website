import type { CreatorProfile } from '../profileTypes';
import type { ProductRelationship } from '../productTypes';
import { isBlockActive } from '../scheduleRules';

const DISCLOSURES = {
  affiliate: 'Some links are affiliate links: I may earn a commission if you buy through them.',
  sponsored: 'Some items are sponsored or were gifted to me.',
  both: 'Some links are affiliate or sponsored: I may earn a commission or other compensation.',
} as const;

export function productRelationshipLabel(relationship: unknown): 'Affiliate link' | 'Sponsored' | undefined {
  if (relationship === 'affiliate') return 'Affiliate link';
  if (relationship === 'sponsored') return 'Sponsored';
  return undefined;
}

export function pageDisclosure(profile: CreatorProfile, now?: number): string | undefined {
  const relationships = new Set<ProductRelationship>();
  for (const block of profile.blocks) {
    if ((block.type !== 'link' && block.type !== 'bento_card') || !isBlockActive(block, now)) continue;
    const relationship = block.metadata?.product?.relationship;
    if (relationship === 'affiliate' || relationship === 'sponsored') relationships.add(relationship);
  }

  if (relationships.size === 0) return undefined;
  const customText = profile.commerce?.disclosureText;
  if (typeof customText === 'string' && customText.trim() && customText.trim().length <= 280) return customText.trim();
  if (relationships.has('affiliate') && relationships.has('sponsored')) return DISCLOSURES.both;
  if (relationships.has('affiliate')) return DISCLOSURES.affiliate;
  return DISCLOSURES.sponsored;
}
