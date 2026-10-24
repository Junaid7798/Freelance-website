import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import type { ProfileBlock } from '@/lib/types';
import type { FlagshipId } from './theme';
import type { BlockPlan } from './stage4Layout';

interface Stage4CardProps {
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
  plan?: BlockPlan;
}

function Artwork({ image, onImageError, imageRef, className, width = 1200, height = 900 }: Pick<Stage4CardProps, 'image' | 'onImageError' | 'imageRef'> & { className: string; width?: number; height?: number }): ReactElement | null {
  if (!image) return null;
  return <SafeImage src={image} alt="" width={width} height={height} className={className} onError={onImageError} imageRef={imageRef} />;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

const DESTINATION = ['link', 'bento_card'];

function renderCanvas(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, ordinal, image } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (image) return <figure className="engine-plate">
    <div className="engine-plate-frame"><Artwork {...props} className="engine-plate-image" /><span className="engine-plate-number" aria-hidden>{pad(ordinal)}</span></div>
    <figcaption>{copy}<div className="engine-plate-action">{price}{arrow}</div></figcaption>
  </figure>;
  return <div className="engine-canvas-row"><span className="engine-canvas-number" aria-hidden>{pad(ordinal)}</span>{copy}{price}{arrow}</div>;
}

function renderLearn(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, plan } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (block.isSpotlight) return <div className="engine-enroll">{copy}<div className="engine-enroll-action">{price}{arrow}</div></div>;
  return <div className="engine-lesson">
    <span className="engine-lesson-node" aria-hidden>{plan?.sequence ?? props.ordinal}</span>
    <div className="engine-lesson-body">{copy}<Artwork {...props} className="engine-lesson-image" width={600} height={400} /></div>
    <div className="engine-lesson-action">{price}{arrow}</div>
  </div>;
}

function renderIndex(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, ordinal } = props;
  if (!DESTINATION.includes(block.type) && block.type !== 'map_location' && block.type !== 'whatsapp_chat') return null;
  return <div className="engine-index-row">
    <span className="engine-index-ref" aria-hidden>{pad(ordinal)}</span>{copy}
    <Artwork {...props} className="engine-index-thumb" width={200} height={200} />{price}{arrow}
  </div>;
}

function renderPress(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (block.isSpotlight) return <div className="engine-press-kit">{copy}<div className="engine-press-kit-action">{price}{arrow}</div></div>;
  return <div className="engine-clipping">
    <span className="engine-clipping-mark" aria-hidden />
    <div className="engine-clipping-body">{copy}<Artwork {...props} className="engine-clipping-image" width={600} height={400} /></div>
    <div className="engine-clipping-action">{price}{arrow}</div>
  </div>;
}

function renderMotion(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, ordinal, image } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (image && !block.isSpotlight) return <figure className="engine-feature">
    <div className="engine-feature-frame"><Artwork {...props} className="engine-feature-image" width={1400} height={800} /></div>
    <figcaption><span className="engine-feature-number" aria-hidden>{pad(ordinal)}</span>{copy}<div className="engine-feature-action">{price}{arrow}</div></figcaption>
  </figure>;
  return <div className="engine-credit">{copy}<div className="engine-credit-action">{price}{arrow}</div></div>;
}

const SECONDARY = ['whatsapp_chat', 'map_location'];

function renderRelay(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (image && !block.isSpotlight) return <div className="engine-episode-row">
    <Artwork {...props} className="engine-episode-thumb" width={300} height={300} />{copy}<div className="engine-episode-play">{price}{arrow}</div>
  </div>;
  return <div className="engine-relay-tile">{copy}{price}{arrow}</div>;
}

function renderCorner(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || (!DESTINATION.includes(block.type) && !SECONDARY.includes(block.type))) return null;
  if (image && !block.isSpotlight) return <figure className="engine-postcard">
    <Artwork {...props} className="engine-postcard-image" width={1200} height={800} />
    <figcaption>{copy}<div className="engine-postcard-action">{price}{arrow}</div></figcaption>
  </figure>;
  return <div className="engine-chip">{copy}{price}{arrow}</div>;
}

function renderLaunch(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (block.isSpotlight) return <div className="engine-launch-cta">{copy}<div className="engine-launch-cta-action">{price}{arrow}</div></div>;
  if (image) return <div className="engine-launch-feature"><Artwork {...props} className="engine-launch-image" width={600} height={400} />{copy}<div className="engine-launch-feature-action">{price}{arrow}</div></div>;
  return <div className="engine-launch-link">{copy}{price}{arrow}</div>;
}

function renderClub(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || !DESTINATION.includes(block.type)) return null;
  if (block.isSpotlight) return <div className="engine-club-join">{copy}<div className="engine-club-join-action">{price}{arrow}</div></div>;
  if (image) return <figure className="engine-ticket">
    <Artwork {...props} className="engine-ticket-image" width={1200} height={800} />
    <figcaption>{copy}<div className="engine-ticket-action">{price}{arrow}</div></figcaption>
  </figure>;
  return <div className="engine-club-card">{copy}<div className="engine-club-card-action">{price}{arrow}</div></div>;
}

function renderPractice(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || (!DESTINATION.includes(block.type) && !SECONDARY.includes(block.type))) return null;
  if (block.isSpotlight) return <div className="engine-practice-cta">{copy}<div className="engine-practice-cta-action">{price}{arrow}</div></div>;
  return <div className="engine-service">
    {copy}{image && <Artwork {...props} className="engine-service-image" width={900} height={600} />}<div className="engine-service-action">{price}{arrow}</div>
  </div>;
}

export function renderStage4Card(props: Stage4CardProps): ReactElement | null {
  switch (props.template) {
    case 'relay': return renderRelay(props);
    case 'corner': return renderCorner(props);
    case 'launch': return renderLaunch(props);
    case 'club': return renderClub(props);
    case 'practice': return renderPractice(props);
    case 'canvas': return renderCanvas(props);
    case 'learn': return renderLearn(props);
    case 'index': return renderIndex(props);
    case 'press': return renderPress(props);
    case 'motion': return renderMotion(props);
    default: return null;
  }
}
