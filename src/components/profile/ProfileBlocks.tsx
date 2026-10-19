import type { ReactElement } from 'react';
import { isBlockActive } from '@/lib/types';
import { useScheduleNow } from '@/lib/schedule';
import { ProfileProps } from './types';
import { AudioTrack } from './AudioTrack';
import { BusinessHours } from './BusinessHours';
import { LeadCapture } from './LeadCapture';
import { LinkCard } from './LinkCard';
import { MediaEmbed } from './MediaEmbed';
import { SocialLinks } from './SocialLinks';

export function ProfileBlocks(props: ProfileProps): ReactElement {
  const now = useScheduleNow(props.profile.blocks);
  const blocks = props.profile.blocks.filter((block) => isBlockActive(block, now)).sort((a, b) => a.sortOrder - b.sortOrder);
  return <div className="profile-blocks">{blocks.map((block) => {
    switch (block.type) {
      case 'header_text': return <h2 key={block.id} className="profile-section-title">{block.title}</h2>;
      case 'lead_capture': return <LeadCapture key={block.id} {...props} block={block} />;
      case 'audio_track': return <AudioTrack key={block.id} {...props} block={block} />;
      case 'store_hours': return <BusinessHours key={block.id} {...props} block={block} />;
      case 'media_embed': return <MediaEmbed key={block.id} {...props} block={block} />;
      case 'social_strip': return <section key={block.id} aria-label={block.title}><SocialLinks {...props} /></section>;
      default: return <LinkCard key={block.id} {...props} block={block} />;
    }
  })}</div>;
}
