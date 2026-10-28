import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { pageDisclosure } from '@/lib/commerce/disclosure';
import { useScheduleNow } from '@/lib/schedule';
import '../product-disclosure.css';

export function hasCompensatedProducts(profile: CreatorProfile): boolean {
  return profile.blocks.some(block => (block.type === 'link' || block.type === 'bento_card')
    && (block.metadata?.product?.relationship === 'affiliate' || block.metadata?.product?.relationship === 'sponsored'));
}

export function ProductDisclosure({ profile }: { profile: CreatorProfile }): ReactElement | null {
  const now = useScheduleNow(profile.blocks);
  const text = pageDisclosure(profile, now);
  if (!text) return null;
  return <aside data-product-disclosure="true" role="note" aria-label="Affiliate and sponsorship disclosure">{text}</aside>;
}
