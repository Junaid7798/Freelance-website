import type { CSSProperties, ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import type { FlagshipId } from './theme';

export interface Stage3CardProps {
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

function MarketMedia(props: Stage3CardProps): ReactElement | null {
  if (!props.image) return null;
  return <div className="engine-product-media" style={{ '--engine-media': `url(${JSON.stringify(props.image)})` } as CSSProperties}><CardImage {...props} /></div>;
}

function ActionLabel({ className, label, arrow }: { className: string; label: string; arrow: ReactElement | null }): ReactElement | null {
  return arrow ? <span className={className}><span>{label}</span>{arrow}</span> : null;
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
  const { template, block, copy, price, arrow, compact, firstRelease, firstVisual, image } = props;
  const hasDestination = Boolean(block.destinationUrl);
  if (template === 'gather' && block.type === 'tour_date') {
    const label = block.metadata?.ticketStatus ? 'Get tickets' : 'RSVP';
    return <div className={`engine-event-entry${block.metadata?.date ? '' : ' engine-event-undated'}`}>
      <EventDate date={block.metadata?.date} />
      <div className="engine-event-body">{copy}<div className="engine-event-action">{price}
        {hasDestination ? <ActionLabel className="engine-event-cta" label={label} arrow={arrow} /> : arrow}</div></div>
      {image && <div className="engine-event-art"><CardImage {...props} /></div>}
    </div>;
  }
  if (compact) return null;
  if (template === 'market' && ['link', 'bento_card'].includes(block.type) && !block.isSpotlight) {
    const label = block.metadata?.price ? 'Buy' : 'View';
    const action = hasDestination ? <ActionLabel className="engine-product-action" label={label} arrow={arrow} /> : arrow;
    return <figure className={`engine-product${image ? '' : ' engine-product-text'}`}>
      <MarketMedia {...props} /><figcaption>{copy}<div className="engine-product-details">{price}{action}</div></figcaption>
    </figure>;
  }
  if (template === 'persona' && (firstVisual || firstRelease || block.isSpotlight)) return <figure className={`engine-persona-story${image ? '' : ' engine-persona-story-text'}`}>
    <CardImage {...props} /><figcaption>{copy}<div className="engine-story-action">{price}{arrow}</div></figcaption>
  </figure>;
  if (template === 'resume' && block.isSpotlight) return <div className="engine-dossier-entry engine-dossier-primary">
    <div className="engine-dossier-body">{copy}</div>{price}{arrow && <span className="engine-dossier-go">{arrow}</span>}
  </div>;
  if (template === 'resume') return <div className="engine-dossier-entry">
    <span className="engine-dossier-index" aria-hidden />
    <div className="engine-dossier-body">{image && <div className="engine-dossier-image"><CardImage {...props} /></div>}{copy}</div>{price}{arrow}
  </div>;
  return null;
}

interface TimelineRow { when?: string; role: string; place?: string }

const MONTH = String.raw`(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+`;
const RANGE_DASH = String.raw`\s*[-–—]\s*`;
const SEPARATOR = String.raw`(?:[-–—:·|]\s*|\s)(\S.*)$`;
const TIME = String.raw`\d{1,2}[:.]\d{2}(?:\s?[ap]\.?m\.?)?`;
const YEAR = String.raw`(?:${MONTH})?(?:19|20)\d{2}`;
const TIME_LINE = new RegExp(String.raw`^\s*(${TIME}(?:${RANGE_DASH}${TIME})?|\d{1,2}\s?[ap]m)\s*${SEPARATOR}`, 'i');
const DATE_LINE = new RegExp(String.raw`^\s*(${YEAR}(?:${RANGE_DASH}(?:${YEAR}|present|now|current|today))?)\s*${SEPARATOR}`, 'i');
const PLACE_SPLIT = /\s(?:·|—|–|\||@|at)\s/;

/** Splits creator-supplied lines into rows. Lines without a leading time or date stay as plain rows. */
export function parseTimelineLines(text: string | undefined, kind: 'time' | 'date'): TimelineRow[] | null {
  const lines = (text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const pattern = kind === 'time' ? TIME_LINE : DATE_LINE;
  let firm = kind === 'time';
  const rows = lines.map((line): TimelineRow => {
    const match = pattern.exec(line);
    if (!match) return { role: line };
    // A bare year before a word ("2015 marked my move...") may be prose; a range or explicit separator is a firm date.
    if (/[-–—]/.test(match[1]) || /^[-–—:·|]/.test(line.slice(line.indexOf(match[1]) + match[1].length).trimStart())) firm = true;
    if (kind === 'time') return { when: match[1], role: match[2] };
    const [role, ...rest] = match[2].split(PLACE_SPLIT);
    return { when: match[1], role, place: rest.join(' · ') || undefined };
  });
  const dated = rows.filter(row => row.when).length;
  return dated >= 2 || (dated === 1 && firm) ? rows : null;
}

/** A structured rendering for Resume experience and Gather agenda text; null keeps the default section. */
export function renderStage3Section(template: FlagshipId, block: ProfileBlock): ReactElement | null {
  if (template !== 'resume' && template !== 'gather') return null;
  const rows = parseTimelineLines(block.subtitle, template === 'gather' ? 'time' : 'date');
  if (!rows) return null;
  return <section className="engine-section-copy engine-timeline-section">
    <h2>{block.title}</h2>
    <ol className="engine-timeline">{rows.map((row, index) => <li key={index} className="engine-timeline-row" data-plain={row.when ? undefined : true}>
      {row.when && <span className="engine-timeline-when">{row.when}</span>}
      <span className="engine-timeline-what"><span className="engine-timeline-role">{row.role}</span>{row.place && <span className="engine-timeline-place">{row.place}</span>}</span>
    </li>)}</ol>
  </section>;
}
