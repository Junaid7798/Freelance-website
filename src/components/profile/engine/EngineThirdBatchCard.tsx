import type { ReactElement } from 'react';
import type { ProfileBlock } from '@/lib/types';
import { Artwork, ArtworkFigure, CardAction, CopyActionCard, CopyArtwork, type Stage4CardProps } from './Stage4CardParts';
import { isThirdBatchTemplate } from './theme';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

const DESTINATION: ReadonlySet<ProfileBlock['type']> = new Set(['link', 'bento_card']);
const SECONDARY: ReadonlySet<ProfileBlock['type']> = new Set(['whatsapp_chat', 'map_location']);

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

/** Cards for Learn, Index, Relay, Corner, Launch, Club and Practice; plain-row arrangements and other templates return null. */
export function renderThirdBatchCard(props: Stage4CardProps): ReactElement | null {
  if (!isThirdBatchTemplate(props.template)) return null;
  switch (props.template) {
    case 'learn': return renderLearn(props);
    case 'index': return renderIndex(props);
    case 'relay': return renderRelay(props);
    case 'corner': return renderCorner(props);
    case 'launch': return renderLaunch(props);
    case 'club': return renderClub(props);
    case 'practice': return renderPractice(props);
    default: return null;
  }
}
