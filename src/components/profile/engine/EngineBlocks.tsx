import type { ReactElement } from 'react';
import { SafeImage } from '@/components/SafeImage';
import { isBlockActive, type ProfileBlock } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { safeImageUrl } from '@/lib/urlSafety';
import { AudioTrack } from '../AudioTrack';
import { BusinessHours } from '../BusinessHours';
import { LeadCapture } from '../LeadCapture';
import { MediaEmbed } from '../MediaEmbed';
import { PreviewEditRegion } from '../PreviewEditRegion';
import { SocialLinks } from '../SocialLinks';
import { fullWidthGridCards } from '../presentation';
import type { ProfileProps } from '../types';
import { EngineLinkCard, type EngineLinkProps } from './EngineLinkCard';
import { type FlagshipId, isThirdBatchTemplate, usesOwnedAudioArtwork } from './theme';
import { marketGridSpans } from './stage3Layout';
import { renderStage3Section } from './EngineStage3Card';
import { blockPlan, type BlockPlan } from './stage4Layout';
import { useEngineImage } from './useEngineImage';

function isLink(block: ProfileBlock): boolean {
  return ['link', 'bento_card', 'whatsapp_chat', 'map_location', 'tour_date'].includes(block.type);
}

function ThirdBatchSection({ block, plan, index }: { block: ProfileBlock; plan?: BlockPlan; index: boolean }): ReactElement {
  return <section className="engine-section-copy" data-heading-index={plan?.headingIndex} data-copy={(block.subtitle?.length ?? 0) > 120 ? 'long' : undefined}>
    <h2>{block.title}</h2>{block.subtitle && <p>{block.subtitle}</p>}
    {index && Boolean(plan?.groupCount) && <span className="engine-section-count">{String(plan?.groupCount).padStart(2, '0')}</span>}
  </section>;
}

function BlockContent(props: EngineLinkProps): ReactElement {
  const { block, template, firstVisual } = props;
  const image = useEngineImage(block.thumbnailUrl);
  switch (block.type) {
    case 'header_text':
      if (isThirdBatchTemplate(template)) return <ThirdBatchSection block={block} plan={props.plan} index={template === 'index'} />;
      return renderStage3Section(template, block) ?? <section className="engine-section-copy"><h2>{block.title}</h2>{block.subtitle && <p>{block.subtitle}</p>}</section>;
    case 'lead_capture': return <LeadCapture {...props} />;
    case 'store_hours': return <BusinessHours {...props} engine />;
    case 'media_embed': return template === 'relay'
      ? <div className="engine-episode">{image.source && <SafeImage src={image.source} alt="" className="engine-episode-art" width={900} height={900} onError={image.onError} imageRef={image.imageRef} />}<MediaEmbed {...props} /></div>
      : <MediaEmbed {...props} />;
    case 'social_strip': return <section aria-label={block.title}><SocialLinks {...props} /></section>;
    case 'audio_track': {
      const profile = { ...props.profile, themeConfig: { ...props.profile.themeConfig, presentation: undefined } };
      return <div className="engine-audio-block">
        {template === 'sound' && firstVisual && image.source && <SafeImage src={image.source} alt="" className="engine-release-artwork" width={900} height={900} onError={image.onError} imageRef={image.imageRef} />}
        {usesOwnedAudioArtwork(template) && image.source && <SafeImage src={image.source} alt="" className="engine-owned-audio-artwork" width={900} height={900} onError={image.onError} imageRef={image.imageRef} />}
        <AudioTrack {...props} profile={profile} />
      </div>;
    }
    default: return <EngineLinkCard {...props} />;
  }
}

export function EngineBlocks({ template, ...props }: ProfileProps & { template: FlagshipId }): ReactElement {
  const now = useScheduleNow(props.profile.blocks);
  const blocks = props.profile.blocks.filter(block => isBlockActive(block, now)).sort((left, right) => left.sortOrder - right.sortOrder);
  const firstVisual = blocks.find(block => safeImageUrl(block.thumbnailUrl) && (isLink(block) || block.type === 'audio_track'))?.id;
  const firstRelease = blocks.find(block => block.type === 'bento_card' || block.type === 'link')?.id;
  const firstLink = blocks.find(isLink)?.id;
  const fullWidth = template === 'market' ? marketGridSpans(blocks) : fullWidthGridCards(blocks, props.profile.themeConfig.contentLayout === 'grid' ? 'portfolio' : undefined);
  const ordinals = new Map(blocks.filter(isLink).map((block, index) => [block.id, index + 1]));
  const plan = isThirdBatchTemplate(template) ? blockPlan(template, blocks) : undefined;
  return <div className="engine-blocks">{blocks.map(block => {
    return <div key={block.id} className="engine-content-item" data-block-id={block.id} data-block-type={block.type}
      data-featured={block.isSpotlight || block.metadata?.colSpan === 2 || undefined} data-first-visual={block.id === firstVisual || undefined}
      data-link={isLink(block) || undefined} data-first-link={block.id === firstLink || undefined}
      data-visual={Boolean(safeImageUrl(block.thumbnailUrl)) && isLink(block) || undefined} data-full-width={fullWidth.has(block.id) || undefined}
      data-span={plan?.get(block.id)?.span}>
      <PreviewEditRegion editing={props.editing} target={{ kind: 'block', blockId: block.id }} label={`Edit ${block.title || 'content block'}`}>
        <BlockContent {...props} template={template} block={block} firstVisual={block.id === firstVisual} firstRelease={block.id === firstRelease} ordinal={ordinals.get(block.id) || 0} plan={plan?.get(block.id)} />
      </PreviewEditRegion>
    </div>;
  })}</div>;
}
