import type { ReactElement } from 'react';
import { ProfileBlock } from '@/lib/types';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { isSafeUrl } from '@/lib/urlSafety';
import { ProfileLink } from './ProfileLink';
import { ProfileProps } from './types';
import { SafeImage } from '@/components/SafeImage';
import { getPresentation } from './presentation';

function embedSource(block: ProfileBlock): string | undefined {
  const id = block.metadata?.embedId;
  if (!id) return;
  switch (block.metadata?.embedType || 'youtube') {
    case 'youtube': return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : undefined;
    case 'spotify': return /^(track|album|playlist|artist|episode|show)\/[a-zA-Z0-9]+$/.test(id) ? `https://open.spotify.com/embed/${id}` : undefined;
    case 'apple_music': return /^([a-z]{2}\/)?(album|playlist|artist)\/[a-zA-Z0-9_./-]+$/.test(id) ? `https://embed.music.apple.com/${id}` : undefined;
    case 'soundcloud': return isSafeUrl(id) && new URL(id).hostname === 'soundcloud.com' ? `https://w.soundcloud.com/player/?url=${encodeURIComponent(id)}` : undefined;
  }
}

export function MediaEmbed({ profile, block, preview, interactivePreview }: ProfileProps & { block: ProfileBlock }): ReactElement {
  const source = embedSource(block);
  return <section className="profile-card profile-media" style={getButtonInlineStyle(profile.themeConfig)} data-embed-type={getPresentation(profile.themeConfig.presentation) ? block.metadata?.embedType : undefined}>
    <h2 className="profile-card-title">{block.title}</h2>
    {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
    {preview && !interactivePreview ? <>{block.thumbnailUrl && <SafeImage src={block.thumbnailUrl} alt="" className="profile-media-poster" width={700} height={500} />}<p className="profile-form-note">Playback is disabled in this preview.</p></> : source ? <iframe src={source} title={block.title} loading="lazy" allow="encrypted-media; fullscreen; picture-in-picture"
      sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin" /> : <p className="profile-form-note">Embedded preview is unavailable.</p>}
    {block.destinationUrl && <ProfileLink profile={profile} preview={preview} interactivePreview={interactivePreview} destination={block.destinationUrl} linkId={block.id} className="profile-inline-link">Open media</ProfileLink>}
  </section>;
}
