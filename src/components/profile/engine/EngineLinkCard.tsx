import type { ReactElement, ReactNode } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileLink } from '../ProfileLink';
import type { ProfileProps } from '../types';
import { renderStage3Card } from './EngineStage3Card';
import { renderStage4Card } from './EngineStage4Card';
import type { BlockPlan } from './stage4Layout';
import type { FlagshipId } from './theme';
import { useEngineImage } from './useEngineImage';
import { ProductCard } from '../product/ProductCard';

export interface EngineLinkProps extends ProfileProps {
  block: ProfileBlock;
  template: FlagshipId;
  firstVisual: boolean;
  ordinal: number;
  firstRelease?: boolean;
  plan?: BlockPlan;
}

interface CardProps extends EngineLinkProps {
  image?: string;
  onImageError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
}

function CardCopy({ block, soldOut, agenda }: { block: ProfileBlock; soldOut: boolean; agenda?: boolean }): ReactElement {
  const metadata = block.metadata;
  const status = soldOut ? 'Sold out' : metadata?.ticketStatus === 'selling_fast' ? 'Selling fast' : metadata?.badgeText;
  const eventDetails = [!agenda && metadata?.date, metadata?.venue, metadata?.city].filter(Boolean).join(' · ');
  return <div className="engine-card-copy">
    <h2 className="engine-card-title">{block.title}</h2>
    {block.subtitle && <p className="engine-card-description">{block.subtitle}</p>}
    {block.type === 'map_location' && metadata?.address && <p className="engine-card-description engine-address">{metadata.address}</p>}
    {block.type === 'tour_date' && eventDetails && <p className="engine-card-description">{eventDetails}</p>}
    {status && <span className="engine-card-status">{status}</span>}
  </div>;
}

function CardContent({ profile, block, template, firstVisual, firstRelease, ordinal, plan, image, onImageError, imageRef }: CardProps): ReactElement {
  const soldOut = block.type === 'tour_date' && block.metadata?.ticketStatus === 'sold_out';
  const arrangement = profile.themeConfig.contentLayout;
  const compact = arrangement === 'directory' || arrangement === 'agenda';
  const copy = <CardCopy block={block} soldOut={soldOut} agenda={arrangement === 'agenda'} />;
  const price = block.metadata?.price ? <span className="engine-price">{block.metadata.price}</span> : null;
  const arrow = soldOut || (block.type === 'link' && !block.destinationUrl) ? null : <ArrowUpRight size={21} className="engine-card-arrow" aria-hidden />;
  const cardProps = { template, block, copy, price, arrow, compact, firstRelease, firstVisual, ordinal, image, onImageError, imageRef };
  const family = renderStage3Card(cardProps) ?? renderStage4Card({ ...cardProps, plan });
  if (family) return family;
  if (template === 'frame' && image && !compact) return <figure className="engine-project">
    <SafeImage src={image} alt="" width={1200} height={900} className="engine-project-image" onError={onImageError} imageRef={imageRef} />
    <figcaption>{copy}{price}{arrow}</figcaption>
  </figure>;
  if (template === 'journal' && !compact) return <div className="engine-reading-entry">
    <span className="engine-reading-number" aria-hidden>{String(ordinal).padStart(2, '0')}</span>
    <div className="engine-reading-body">{copy}{image && <SafeImage src={image} alt="" width={900} height={600} className="engine-essay-image" onError={onImageError} imageRef={imageRef} />}</div>
    {price}{arrow}
  </div>;
  if (template === 'sound' && image && firstVisual && !compact) return <figure className="engine-release">
    <SafeImage src={image} alt="" width={900} height={900} className="engine-release-artwork" onError={onImageError} imageRef={imageRef} />
    <figcaption>{copy}{price}{arrow}</figcaption>
  </figure>;
  if (template === 'sound' && firstRelease && !image && !compact) return <div className="engine-release-typography">
    {copy}<div className="engine-release-details">{price}{arrow}</div>
  </div>;
  if (template === 'table' && price && !block.isSpotlight && arrangement !== 'agenda') return <div className="engine-menu-entry">
    {image && <SafeImage src={image} alt="" width={112} height={112} className="engine-link-thumb" onError={onImageError} imageRef={imageRef} />}{copy}{price}
  </div>;
  return <div className="engine-link-row">
    {arrangement === 'agenda' && <span className="engine-agenda-index">{block.type === 'tour_date' && block.metadata?.date
      ? <time dateTime={block.metadata.date}>{block.metadata.date}</time> : String(ordinal).padStart(2, '0')}</span>}
    {template === 'frame' && !image && arrangement !== 'agenda' && <span className="engine-work-number" aria-hidden>{String(ordinal).padStart(2, '0')}</span>}
    {image && <SafeImage src={image} alt="" width={100} height={100} className="engine-link-thumb" onError={onImageError} imageRef={imageRef} />}
    {block.type === 'map_location' && <MapPin size={23} className="engine-card-icon" aria-hidden />}
    {block.type === 'whatsapp_chat' && <WhatsappLogo size={23} className="engine-card-icon" aria-hidden />}
    {copy}{price}{arrow}
  </div>;
}

function LinkContainer({ children, image, ...props }: EngineLinkProps & { children: ReactNode; image?: string }): ReactElement {
  const { profile, block, preview, interactivePreview, template, firstVisual } = props;
  const phone = block.metadata?.phone?.replace(/\D/g, '');
  const chat = phone ? `https://wa.me/${phone}${block.metadata?.prefilledMessage ? `?text=${encodeURIComponent(block.metadata.prefilledMessage)}` : ''}` : undefined;
  const map = block.metadata?.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(block.metadata.address)}` : undefined;
  const destination = block.destinationUrl || (block.type === 'whatsapp_chat' ? chat : block.type === 'map_location' ? map : undefined);
  const soldOut = block.type === 'tour_date' && block.metadata?.ticketStatus === 'sold_out';
  const details = block.type === 'tour_date' ? [block.metadata?.date, block.metadata?.venue, block.metadata?.city] : [];
  const label = [block.title, block.subtitle, block.metadata?.price, block.type === 'map_location' && block.metadata?.address, ...details, soldOut && 'sold out'].filter(Boolean).join(': ');
  const attributes = {
    className: 'engine-link-card',
    'aria-label': label,
    style: block.isSpotlight ? getButtonInlineStyle(profile.themeConfig) : undefined,
    'data-visual': Boolean(image) || undefined,
    'data-image-failed': Boolean(block.thumbnailUrl) && !image || undefined,
    'data-first-visual': firstVisual || undefined,
    'data-primary': block.isSpotlight || undefined,
    'data-menu': template === 'table' && Boolean(block.metadata?.price) && !block.isSpotlight || undefined,
  };
  if (soldOut || !destination) return <section {...attributes}>{children}</section>;
  return <ProfileLink {...attributes} profile={profile} preview={preview} interactivePreview={interactivePreview} destination={destination} linkId={block.id}>{children}</ProfileLink>;
}

function LegacyEngineLinkCard(props: EngineLinkProps): ReactElement {
  const image = useEngineImage(props.block.thumbnailUrl);
  return <LinkContainer {...props} image={image.source}><CardContent {...props} image={image.source} onImageError={image.onError} imageRef={image.imageRef} /></LinkContainer>;
}

export function EngineLinkCard(props: EngineLinkProps): ReactElement {
  const { block } = props;
  if ((block.type === 'link' || block.type === 'bento_card') && block.metadata?.product) {
    return <ProductCard {...props} product={block.metadata.product} engine />;
  }
  return <LegacyEngineLinkCard {...props} />;
}
