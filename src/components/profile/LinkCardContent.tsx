import type { ReactElement } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo';
import { ProductThumb, SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import type { CardTreatment } from './presentation';

interface Props {
  block: ProfileBlock;
  soldOut: boolean;
  wide: boolean;
  treatment?: CardTreatment;
}

export function LinkCardContent({ block, soldOut, wide, treatment }: Props): ReactElement {
  const metadata = block.metadata;
  const imageLed = treatment === 'image';
  const menu = treatment === 'menu';
  const cover = treatment ? imageLed : wide;
  const price = treatment && metadata?.price;
  const badge = [metadata?.badgeText, !treatment && metadata?.price].filter(Boolean).join(' · ');
  // A plain link with no destination renders as a non-clickable card, so it must not show the open-link arrow.
  const plainTitle = block.type === 'link' && !block.destinationUrl;
  const status = soldOut ? 'Sold out' : metadata?.ticketStatus === 'selling_fast' ? 'Selling fast' : badge;
  return <>
    {cover && block.thumbnailUrl && <SafeImage src={block.thumbnailUrl} alt="" className="profile-card-cover" width={700} height={imageLed ? 525 : 350} />}
    <div className="profile-card-row">
      {!cover && <ProductThumb src={block.thumbnailUrl} />}
      {block.type === 'whatsapp_chat' && <WhatsappLogo size={28} className="profile-block-icon" />}
      {block.type === 'map_location' && <MapPin size={28} className="profile-block-icon" />}
      <div className="profile-card-copy">
        <h2 className="profile-card-title">{block.title}</h2>
        {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
        {block.type === 'map_location' && metadata?.address && <p className="profile-card-subtitle">{metadata.address}</p>}
        {block.type === 'tour_date' && <p className="profile-card-subtitle">{[metadata?.date, metadata?.venue, metadata?.city].filter(Boolean).join(' · ')}</p>}
        {status && <span className="profile-card-badge">{status}</span>}
        {price && !menu && <p className="profile-card-price">{price}</p>}
      </div>
      {price && menu && <span className="profile-card-price">{price}</span>}
      {!soldOut && !plainTitle && <ArrowUpRight size={20} className="profile-card-arrow" aria-hidden />}
    </div>
  </>;
}
