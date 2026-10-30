import type { ReactElement, ReactNode } from 'react';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileBlock } from '@/lib/types';
import { ProfileLink } from './ProfileLink';
import { ProfileProps } from './types';
import { LinkCardContent } from './LinkCardContent';
import { cardTreatment, getPresentation, isVisualLink, resolveBlockShape } from './presentation';
import { ProductCard } from './product/ProductCard';

export function LinkCard({ profile, block, preview, interactivePreview, primary, children }: ProfileProps & { block: ProfileBlock; primary?: boolean; children?: ReactNode }): ReactElement {
  if ((block.type === 'link' || block.type === 'bento_card') && block.metadata?.product) {
    return <ProductCard profile={profile} block={block} product={block.metadata.product} preview={preview} interactivePreview={interactivePreview} primary={primary} />;
  }
  const metadata = block.metadata;
  const phone = metadata?.phone?.replace(/\D/g, '');
  const chat = phone ? `https://wa.me/${phone}${metadata?.prefilledMessage ? `?text=${encodeURIComponent(metadata.prefilledMessage)}` : ''}` : undefined;
  const map = metadata?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(metadata.address)}` : undefined;
  const destination = block.destinationUrl || (block.type === 'whatsapp_chat' ? chat : block.type === 'map_location' ? map : undefined);
  const soldOut = block.type === 'tour_date' && metadata?.ticketStatus === 'sold_out';
  const shape = resolveBlockShape(block, profile.themeConfig.contentLayout);
  // An explicit shape replaces the old card-size setting.
  const wideCard = shape ? shape === 'feature' : block.type === 'bento_card' && metadata?.colSpan === 2;
  const presentation = getPresentation(profile.themeConfig.presentation);
  const base = presentation ? cardTreatment(presentation, block) : undefined;
  const treatment = shape && base ? (shape === 'feature' && isVisualLink(block) ? 'image' : base === 'image' ? 'row' : base) : base;
  const content = children === undefined ? <LinkCardContent block={block} soldOut={soldOut} wide={wideCard} treatment={treatment} /> : children;
  const className = `profile-card profile-link-card ${block.isSpotlight ? 'profile-spotlight' : ''} ${wideCard ? 'profile-featured' : ''}`;
  const style = getButtonInlineStyle(profile.themeConfig);
  const attributes = { 'data-card-treatment': treatment, 'data-primary': primary || undefined };
  if (soldOut || !destination) return <section className={className} style={style} {...attributes} aria-label={soldOut ? `${block.title}: sold out` : undefined}>{content}</section>;
  return <ProfileLink profile={profile} preview={preview} interactivePreview={interactivePreview} destination={destination} linkId={block.id} className={className} style={style} {...attributes}>{content}</ProfileLink>;
}
