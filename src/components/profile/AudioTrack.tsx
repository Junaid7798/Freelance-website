'use client';

import { useRef, useState, type ReactElement } from 'react';
import { safeImageUrl } from '@/lib/urlSafety';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileBlock } from '@/lib/types';
import { ProfileLink } from './ProfileLink';
import { ProfileProps } from './types';
import { SafeImage } from '@/components/SafeImage';
import { getPresentation } from './presentation';

export function AudioTrack({ profile, block, preview, interactivePreview }: ProfileProps & { block: ProfileBlock }): ReactElement {
  const player = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  const source = safeImageUrl(block.metadata?.audioUrl);
  const retry = (): void => { setFailed(false); player.current?.load(); };
  return (
    <section className="profile-card profile-audio" style={getButtonInlineStyle(profile.themeConfig)}>
      {getPresentation(profile.themeConfig.presentation) && block.thumbnailUrl && <SafeImage src={block.thumbnailUrl} alt="" className="profile-audio-artwork" width={600} height={600} />}
      <h2 className="profile-card-title">{block.title}</h2>
      {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
      {preview && !interactivePreview ? <p className="profile-form-note">Playback is disabled in this preview.</p> : source ? <audio ref={player} controls preload="none" aria-label={`Play ${block.title}`} onError={() => setFailed(true)}>
        <source src={source} onError={() => setFailed(true)} />
        Your browser cannot play this audio.
      </audio> : <p className="profile-form-note">Audio preview is unavailable.</p>}
      {failed && <div role="alert" className="profile-error">Audio could not be loaded. <button type="button" onClick={retry}>Try again</button></div>}
      {block.destinationUrl && <ProfileLink profile={profile} preview={preview} interactivePreview={interactivePreview} destination={block.destinationUrl} linkId={block.id} className="profile-inline-link">Open release</ProfileLink>}
    </section>
  );
}
