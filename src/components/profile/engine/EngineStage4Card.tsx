import type { ReactElement } from 'react';
import type { ProfileBlock } from '@/lib/types';
import { Artwork, ArtworkFigure, CardAction, CardCaption, CopyActionCard, CopyArtwork, type Stage4CardProps } from './Stage4CardParts';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

const DESTINATION: ReadonlySet<ProfileBlock['type']> = new Set(['link', 'bento_card']);

function renderCanvas(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, ordinal, image } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (image) return <figure className="engine-plate">
    <div className="engine-plate-frame"><Artwork {...props} className="engine-plate-image" /><span className="engine-plate-number" aria-hidden>{pad(ordinal)}</span></div>
    <CardCaption {...props} actionClassName="engine-plate-action" />
  </figure>;
  return <div className="engine-canvas-row"><span className="engine-canvas-number" aria-hidden>{pad(ordinal)}</span>{copy}{price}{arrow}</div>;
}

function renderLearn(props: Stage4CardProps): ReactElement | null {
  const { block, compact, plan } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (block.isSpotlight) return <CopyActionCard {...props} className="engine-enroll" actionClassName="engine-enroll-action" />;
  return <div className="engine-lesson">
    <span className="engine-lesson-node" aria-hidden>{plan?.sequence ?? props.ordinal}</span>
    <CopyArtwork {...props} className="engine-lesson-body" imageClassName="engine-lesson-image" />
    <CardAction {...props} className="engine-lesson-action" />
  </div>;
}

function renderIndex(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, ordinal } = props;
  if (!DESTINATION.has(block.type) && !SECONDARY.has(block.type)) return null;
  return <div className="engine-index-row">
    <span className="engine-index-ref" aria-hidden>{pad(ordinal)}</span>{copy}
    <Artwork {...props} className="engine-index-thumb" width={200} height={200} />{price}{arrow}
  </div>;
}

function renderPress(props: Stage4CardProps): ReactElement | null {
  const { block, compact } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (block.isSpotlight) return <CopyActionCard {...props} className="engine-press-kit" actionClassName="engine-press-kit-action" />;
  return <div className="engine-clipping">
    <span className="engine-clipping-mark" aria-hidden />
    <CopyArtwork {...props} className="engine-clipping-body" imageClassName="engine-clipping-image" />
    <CardAction {...props} className="engine-clipping-action" />
  </div>;
}

function renderMotion(props: Stage4CardProps): ReactElement | null {
  const { block, compact, ordinal, image } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (image && !block.isSpotlight) return <figure className="engine-feature">
    <div className="engine-feature-frame"><Artwork {...props} className="engine-feature-image" width={1400} height={800} /></div>
    <CardCaption {...props} leading={<span className="engine-feature-number" aria-hidden>{pad(ordinal)}</span>} actionClassName="engine-feature-action" />
  </figure>;
  return <CopyActionCard {...props} className="engine-credit" actionClassName="engine-credit-action" />;
}

const SECONDARY: ReadonlySet<ProfileBlock['type']> = new Set(['whatsapp_chat', 'map_location']);

function renderRelay(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (image && !block.isSpotlight) return <div className="engine-episode-row">
    <Artwork {...props} className="engine-episode-thumb" width={300} height={300} />{copy}<CardAction {...props} className="engine-episode-play" />
  </div>;
  return <div className="engine-relay-tile">{copy}{price}{arrow}</div>;
}

function renderCorner(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || (!DESTINATION.has(block.type) && !SECONDARY.has(block.type))) return null;
  if (image && !block.isSpotlight) return <ArtworkFigure {...props} className="engine-postcard" imageClassName="engine-postcard-image" actionClassName="engine-postcard-action" />;
  return <div className="engine-chip">{copy}{price}{arrow}</div>;
}

function renderLaunch(props: Stage4CardProps): ReactElement | null {
  const { block, copy, price, arrow, compact, image } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (block.isSpotlight) return <CopyActionCard {...props} className="engine-launch-cta" actionClassName="engine-launch-cta-action" />;
  if (image) return <div className="engine-launch-feature"><Artwork {...props} className="engine-launch-image" width={600} height={400} />{copy}<CardAction {...props} className="engine-launch-feature-action" /></div>;
  return <div className="engine-launch-link">{copy}{price}{arrow}</div>;
}

function renderClub(props: Stage4CardProps): ReactElement | null {
  const { block, compact, image } = props;
  if (compact || !DESTINATION.has(block.type)) return null;
  if (block.isSpotlight) return <CopyActionCard {...props} className="engine-club-join" actionClassName="engine-club-join-action" />;
  if (image) return <ArtworkFigure {...props} className="engine-ticket" imageClassName="engine-ticket-image" actionClassName="engine-ticket-action" />;
  return <CopyActionCard {...props} className="engine-club-card" actionClassName="engine-club-card-action" />;
}

function renderPractice(props: Stage4CardProps): ReactElement | null {
  const { block, copy, compact, image } = props;
  if (compact || (!DESTINATION.has(block.type) && !SECONDARY.has(block.type))) return null;
  if (block.isSpotlight) return <CopyActionCard {...props} className="engine-practice-cta" actionClassName="engine-practice-cta-action" />;
  return <div className="engine-service">
    {copy}{image && <Artwork {...props} className="engine-service-image" width={900} height={600} />}<CardAction {...props} className="engine-service-action" />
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
