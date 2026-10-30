import type { ReactElement } from 'react';
import type { ContentLayout } from '@/lib/themeTypes';
import { isBlockActive, type ProfileBlock } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { AudioTrack } from '../AudioTrack';
import { BusinessHours } from '../BusinessHours';
import { LeadCapture } from '../LeadCapture';
import { MediaEmbed } from '../MediaEmbed';
import { PreviewEditRegion } from '../PreviewEditRegion';
import { SocialLinks } from '../SocialLinks';
import type { ProfileProps } from '../types';
import { VisualCard } from './VisualCard';

function isLink(block: ProfileBlock): boolean {
  return ['link', 'bento_card', 'whatsapp_chat', 'map_location', 'tour_date'].includes(block.type);
}

function blockContent(props: ProfileProps & { block: ProfileBlock; designId: string; primary?: boolean }): ReactElement {
  const { block, ...rest } = props;
  switch (block.type) {
    case 'header_text': return <section className="visual-section-copy"><h2>{block.title}</h2>{block.subtitle && <p>{block.subtitle}</p>}</section>;
    case 'lead_capture': return <LeadCapture {...rest} block={block} />;
    case 'audio_track': return <AudioTrack {...rest} block={block} />;
    case 'store_hours': return <BusinessHours {...rest} block={block} />;
    case 'media_embed': return <MediaEmbed {...rest} block={block} />;
    case 'social_strip': return <section aria-label={block.title}><SocialLinks {...rest} /></section>;
    default: return <VisualCard {...rest} block={block} />;
  }
}

function gridSpans(blocks: readonly ProfileBlock[]): ReadonlySet<string> {
  const fullWidth = new Set<string>();
  let pairCandidate: string | undefined;
  for (const block of blocks) {
    if (!isLink(block)) {
      fullWidth.add(block.id);
      if (pairCandidate) fullWidth.add(pairCandidate);
      pairCandidate = undefined;
      continue;
    }
    if (block.isSpotlight || block.metadata?.colSpan === 2) {
      fullWidth.add(block.id);
      if (pairCandidate) fullWidth.add(pairCandidate);
      pairCandidate = undefined;
      continue;
    }
    pairCandidate = pairCandidate ? undefined : block.id;
  }
  if (pairCandidate) fullWidth.add(pairCandidate);
  return fullWidth;
}

export function VisualBlocks(props: ProfileProps & { designId: string; layout: ContentLayout }): ReactElement {
  const now = useScheduleNow(props.profile.blocks);
  const blocks = props.profile.blocks.filter(block => isBlockActive(block, now)).sort((left, right) => left.sortOrder - right.sortOrder);
  const links = blocks.filter(isLink);
  const primary = blocks.find(block => block.isSpotlight)?.id || links[0]?.id;
  const fullWidth = props.layout === 'grid' ? gridSpans(blocks) : new Set<string>();
  return <div className="visual-blocks" data-block-layout={props.layout}>{blocks.map(block => <div key={block.id}
    className="visual-content-item" data-block-id={block.id} data-block-type={block.type}
    data-full-width={fullWidth.has(block.id) || undefined}>
    <PreviewEditRegion editing={props.editing} target={{ kind: 'block', blockId: block.id }} label={`Edit ${block.title || 'content block'}`}>
      {blockContent({ ...props, block, primary: block.id === primary })}
    </PreviewEditRegion>
  </div>)}</div>;
}
