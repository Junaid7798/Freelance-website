import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import type { FlagshipId } from './theme';

interface Stage3CardProps {
  template: FlagshipId;
  block: ProfileBlock;
  image?: string;
  onImageError: () => void;
  imageRef: (node: HTMLImageElement | null) => void;
  copy: ReactElement;
  price: ReactElement | null;
  arrow: ReactElement | null;
  compact: boolean;
  firstRelease?: boolean;
  firstVisual: boolean;
  ordinal: number;
}

function CardImage({ image, onImageError, imageRef }: Stage3CardProps): ReactElement | null {
  if (!image) return null;
  return <SafeImage src={image} alt="" width={1200} height={1000} className="engine-owned-image" onError={onImageError} imageRef={imageRef} />;
}

function EventDate({ date }: { date?: string }): ReactElement | null {
  if (!date) return null;
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!isoDate) return <time className="engine-event-date" dateTime={date}>{date}</time>;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) {
    return <time className="engine-event-date" dateTime={date}>{date}</time>;
  }
  return <time className="engine-event-date" dateTime={date}>
    <span className="engine-event-day">{isoDate[3]}</span>
    <span className="engine-event-month">{parsed.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })} {isoDate[1]}</span>
  </time>;
}

export function renderStage3Card(props: Stage3CardProps): ReactElement | null {
  const { template, block, copy, price, arrow, compact, firstRelease, firstVisual, ordinal, image } = props;
  if (template === 'gather' && block.type === 'tour_date') return <div className={`engine-event-entry${block.metadata?.date ? '' : ' engine-event-undated'}`}>
    <EventDate date={block.metadata?.date} /><div className="engine-event-body">{copy}<div className="engine-event-action">{price}{arrow}</div></div>
    {image && <div className="engine-event-art"><CardImage {...props} /></div>}
  </div>;
  if (compact) return null;
  if (template === 'market' && ['link', 'bento_card'].includes(block.type) && !block.isSpotlight) return <figure className={`engine-product${image ? '' : ' engine-product-text'}`}>
    <CardImage {...props} /><figcaption>{copy}<div className="engine-product-details">{price}{arrow}</div></figcaption>
  </figure>;
  if (template === 'persona' && (firstVisual || firstRelease || block.isSpotlight)) return <figure className={`engine-persona-story${image ? '' : ' engine-persona-story-text'}`}>
    <CardImage {...props} /><figcaption>{copy}<div className="engine-story-action">{price}{arrow}</div></figcaption>
  </figure>;
  if (template === 'resume') return <div className="engine-dossier-entry">
    <span className="engine-dossier-index" aria-hidden>{String(ordinal).padStart(2, '0')}</span>
    <div className="engine-dossier-body">{image && <div className="engine-dossier-image"><CardImage {...props} /></div>}{copy}</div>{price}{arrow}
  </div>;
  return null;
}
