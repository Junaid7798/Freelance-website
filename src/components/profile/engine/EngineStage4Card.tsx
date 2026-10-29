import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { Stage3CardProps } from './EngineStage3Card';
import { renderThirdBatchCard } from './EngineThirdBatchCard';
import type { Stage4CardProps } from './Stage4CardParts';

function Ordinal({ value, className, counted }: { value: number; className: string; counted?: boolean }): ReactElement | null {
  // Press numbers its clippings with a CSS counter so the press kit above them does not take number one.
  if (counted) return <span className={className} aria-hidden />;
  return value ? <span className={className} aria-hidden>{String(value).padStart(2, '0')}</span> : null;
}

function CardImage({ image, onImageError, imageRef, className }: Stage3CardProps & { className: string }): ReactElement | null {
  if (!image) return null;
  return <SafeImage src={image} alt="" width={1200} height={900} className={className} onError={onImageError} imageRef={imageRef} />;
}

function canvasCard(props: Stage3CardProps): ReactElement {
  const { image, copy, price, arrow, ordinal, block } = props;
  const featured = block.isSpotlight || block.metadata?.colSpan === 2;
  return <figure className={`engine-tile${image ? '' : ' engine-tile-text'}`} data-featured={featured || undefined}>
    {image && <div className="engine-tile-plate"><CardImage {...props} className="engine-tile-image" /></div>}
    <figcaption><Ordinal value={ordinal} className="engine-tile-number" />{copy}<span className="engine-tile-end">{price}{arrow}</span></figcaption>
  </figure>;
}

function motionCard(props: Stage3CardProps): ReactElement {
  const { image, copy, price, arrow, ordinal } = props;
  if (image) return <figure className="engine-still">
    <div className="engine-still-frame"><CardImage {...props} className="engine-still-image" /></div>
    <figcaption><Ordinal value={ordinal} className="engine-still-number" />{copy}<span className="engine-still-end">{price}{arrow}</span></figcaption>
  </figure>;
  return <div className="engine-credit">
    <Ordinal value={ordinal} className="engine-credit-number" />{copy}{price}{arrow}
  </div>;
}

function pressCard(props: Stage3CardProps): ReactElement {
  const { image, copy, price, arrow, ordinal, block } = props;
  if (block.isSpotlight) return <div className="engine-kit">
    <div className="engine-kit-body">{copy}</div>{price}{arrow}
  </div>;
  return <div className="engine-clip">
    <Ordinal value={ordinal} className="engine-clip-number" counted />
    <div className="engine-clip-body">{copy}</div>
    <span className="engine-clip-end">{price}{arrow}</span>
    {image && <CardImage {...props} className="engine-clip-image" />}
  </div>;
}

/** Cards for the Canvas, Motion, Press and third-batch compositions. Plain-row arrangements fall through to the shared row. */
export function renderStage4Card(props: Stage3CardProps & Pick<Stage4CardProps, 'plan'>): ReactElement | null {
  const thirdBatch = renderThirdBatchCard(props);
  if (thirdBatch) return thirdBatch;
  if (props.compact || !['link', 'bento_card'].includes(props.block.type)) return null;
  if (props.template === 'canvas') return canvasCard(props);
  if (props.template === 'motion') return motionCard(props);
  if (props.template === 'press') return pressCard(props);
  return null;
}
