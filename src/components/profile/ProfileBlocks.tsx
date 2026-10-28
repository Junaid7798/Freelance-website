import type { ReactElement } from 'react';
import { isBlockActive, type ProfileBlock } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { ProfileProps } from './types';
import { AudioTrack } from './AudioTrack';
import { BusinessHours } from './BusinessHours';
import { LeadCapture } from './LeadCapture';
import { LinkCard } from './LinkCard';
import { MediaEmbed } from './MediaEmbed';
import { SocialLinks } from './SocialLinks';
import { PreviewEditRegion } from './PreviewEditRegion';
import { fullWidthGridCards, getPresentation, isGridCard, isVisualLink, pairHalves, resolveBlockShape } from './presentation';

export function BlockContent({ block, primary, ...props }: ProfileProps & { block: ProfileBlock; primary?: boolean }): ReactElement {
  switch (block.type) {
    case 'header_text': return <section className="profile-section-copy"><h2 className="profile-section-title">{block.title}</h2>{block.subtitle && <p>{block.subtitle}</p>}</section>;
    case 'lead_capture': return <LeadCapture {...props} block={block} />;
    case 'audio_track': return <AudioTrack {...props} block={block} />;
    case 'store_hours': return <BusinessHours {...props} block={block} />;
    case 'media_embed': return <MediaEmbed {...props} block={block} />;
    case 'social_strip': return <section aria-label={block.title}><SocialLinks {...props} /></section>;
    default: return <LinkCard {...props} block={block} primary={primary} />;
  }
}

export function ProfileBlocks({ editing, ...props }: ProfileProps): ReactElement {
  const now = useScheduleNow(props.profile.blocks);
  const blocks = props.profile.blocks.filter(block => isBlockActive(block, now)).sort((a, b) => a.sortOrder - b.sortOrder);
  const presentation = getPresentation(props.profile.themeConfig.presentation);
  const gridCards = blocks.filter(isGridCard);
  const fullWidth = fullWidthGridCards(blocks, props.profile.themeConfig.contentLayout === 'grid' ? presentation : undefined);
  const firstVisual = blocks.find(isVisualLink)?.id;
  const primary = blocks.find(block => block.isSpotlight)?.id || gridCards[0]?.id;
  const contentLayout = props.profile.themeConfig.contentLayout;
  const shapeOf = (block: ProfileBlock): ReturnType<typeof resolveBlockShape> => resolveBlockShape(block, contentLayout);
  const shapes = blocks.map(shapeOf);
  const anyShape = shapes.some(Boolean);
  const unpaired = anyShape ? pairHalves(blocks, shapeOf) : undefined;
  return <div className="profile-blocks" data-block-shapes={anyShape ? (shapes.includes('half') ? 'half' : 'flow') : undefined}>{blocks.map((block, index) => <div key={block.id} className="profile-content-item"
    data-block-type={block.type} data-featured={(shapes[index] ? shapes[index] === 'feature' || block.isSpotlight : block.metadata?.colSpan === 2 || block.isSpotlight) || undefined}
    data-first-visual={presentation && block.id === firstVisual || undefined} data-full-width={fullWidth.has(block.id) || undefined}
    data-block-layout={shapes[index]} data-unpaired={shapes[index] === 'half' && unpaired?.has(block.id) || undefined}>
    <PreviewEditRegion editing={editing} target={{ kind: 'block', blockId: block.id }} label={`Edit ${block.title || 'content block'}`}>
      <BlockContent {...props} block={block} primary={presentation && block.id === primary || undefined} />
    </PreviewEditRegion>
  </div>)}</div>;
}
