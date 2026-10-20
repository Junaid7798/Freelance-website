import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo';
import { ProductThumb, SafeImage } from '@/components/SafeImage';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileBlock } from '@/lib/types';
import { ProfileLink } from './ProfileLink';
import { ProfileProps } from './types';

export function LinkCard({ profile, block, preview, interactivePreview }: ProfileProps & { block: ProfileBlock }): ReactElement {
  const metadata = block.metadata;
  const phone = metadata?.phone?.replace(/\D/g, '');
  const chat = phone ? `https://wa.me/${phone}${metadata?.prefilledMessage ? `?text=${encodeURIComponent(metadata.prefilledMessage)}` : ''}` : undefined;
  const map = metadata?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(metadata.address)}` : undefined;
  const destination = block.destinationUrl || (block.type === 'whatsapp_chat' ? chat : block.type === 'map_location' ? map : undefined);
  const soldOut = block.type === 'tour_date' && metadata?.ticketStatus === 'sold_out';
  const wideCard = block.type === 'bento_card' && metadata?.colSpan === 2;
  const content = <>
    {wideCard && block.thumbnailUrl && <SafeImage src={block.thumbnailUrl} alt="" className="profile-card-cover" width={700} height={350} />}
    <div className="profile-card-row">
      {!wideCard && <ProductThumb src={block.thumbnailUrl} />}
      {block.type === 'whatsapp_chat' && <WhatsappLogo size={28} className="profile-block-icon" />}
      {block.type === 'map_location' && <MapPin size={28} className="profile-block-icon" />}
      <div className="profile-card-copy">
        <h2 className="profile-card-title">{block.title}</h2>
        {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
        {block.type === 'map_location' && metadata?.address && <p className="profile-card-subtitle">{metadata.address}</p>}
        {block.type === 'tour_date' && <p className="profile-card-subtitle">{[metadata?.date, metadata?.venue, metadata?.city].filter(Boolean).join(' · ')}</p>}
        {(metadata?.badgeText || metadata?.price || soldOut || metadata?.ticketStatus === 'selling_fast') && <span className="profile-card-badge">
          {soldOut ? 'Sold out' : metadata?.ticketStatus === 'selling_fast' ? 'Selling fast' : [metadata?.badgeText, metadata?.price].filter(Boolean).join(' · ')}
        </span>}
      </div>
      {!soldOut && <ArrowUpRight size={20} className="profile-card-arrow" aria-hidden />}
    </div>
  </>;
  const className = `profile-card profile-link-card ${block.isSpotlight ? 'profile-spotlight' : ''} ${wideCard ? 'profile-featured' : ''}`;
  const style = getButtonInlineStyle(profile.themeConfig);
  if (soldOut || !destination) return <section className={className} style={style} aria-label={soldOut ? `${block.title}: sold out` : undefined}>{content}</section>;
  return <ProfileLink profile={profile} preview={preview} interactivePreview={interactivePreview} destination={destination} linkId={block.id} className={className} style={style}>{content}</ProfileLink>;
}
