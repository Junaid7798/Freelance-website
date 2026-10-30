import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import { useEngineImage } from '../engine/useEngineImage';
import { LinkCard } from '../LinkCard';
import type { ProfileProps } from '../types';

interface VisualCardProps extends ProfileProps {
  block: ProfileBlock;
  designId: string;
  primary?: boolean;
}

interface VisualCardContentProps extends Pick<VisualCardProps, 'block' | 'designId' | 'primary'> {
  image?: string;
  onImageError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
}

function CardContent({ block, designId, primary, image, onImageError, imageRef }: VisualCardContentProps): ReactElement {
  const metadata = block.metadata;
  const soldOut = block.type === 'tour_date' && metadata?.ticketStatus === 'sold_out';
  const details = block.type === 'tour_date' ? [metadata?.date, metadata?.venue, metadata?.city].filter(Boolean).join(' · ') : '';
  const status = soldOut ? 'Sold out' : metadata?.ticketStatus === 'selling_fast' ? 'Selling fast' : metadata?.badgeText;
  const media = Boolean(image);
  return <div className="visual-card-content" data-visual-content={designId} data-featured={primary || block.metadata?.colSpan === 2 || undefined}>
    {media && <div className="visual-card-art" data-image-failed={!image && Boolean(block.thumbnailUrl) || undefined}>
      {image && <SafeImage src={image} alt="" width={1200} height={800} onError={onImageError} imageRef={imageRef} />}
    </div>}
    <div className="visual-card-copy">
      <div className="visual-card-heading"><h2>{block.title}</h2>{metadata?.price && <span className="visual-card-price">{metadata.price}</span>}</div>
      {block.subtitle && <p>{block.subtitle}</p>}
      {block.type === 'map_location' && metadata?.address && <p>{metadata.address}</p>}
      {details && <p>{details}</p>}
      {status && <span className="visual-card-status">{status}</span>}
      {!soldOut && !(block.type === 'link' && !block.destinationUrl) && <span className="visual-card-arrow" aria-hidden>↗</span>}
    </div>
  </div>;
}

export function VisualCard(props: VisualCardProps): ReactElement {
  const image = useEngineImage(props.block.thumbnailUrl);
  const content = <CardContent block={props.block} designId={props.designId} primary={props.primary}
    image={image.source} onImageError={image.onError} imageRef={image.imageRef} />;
  return <LinkCard {...props} block={props.block} primary={props.primary}>{content}</LinkCard>;
}
