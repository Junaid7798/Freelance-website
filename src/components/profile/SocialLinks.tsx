'use client';

import { useState, type ReactElement } from 'react';
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { ShareNetwork } from '@phosphor-icons/react/dist/csr/ShareNetwork';
import { SocialIcon } from '@/components/SocialIcon';
import { ProfileProps } from './types';
import { ProfileLink } from './ProfileLink';
import { PreviewEditRegion } from './PreviewEditRegion';

const PLATFORM_COLORS: Record<string, string> = {
  instagram: '#c13584', youtube: '#c4302b', spotify: '#147b38', facebook: '#1877f2', linkedin: '#0a66c2',
  whatsapp: '#128c4a', telegram: '#007dab', tiktok: '#171717', twitter: '#171717', discord: '#5865f2',
};

export function SocialLinks({ profile, preview = false, interactivePreview = false, editing }: ProfileProps): ReactElement {
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed' | 'preview'>('idle');
  const [shareUrl, setShareUrl] = useState('');
  const theme = profile.themeConfig;
  const share = async (): Promise<void> => {
    const url = window.location.origin + '/' + encodeURIComponent(profile.username || 'preview');
    setShareUrl(url);
    if (preview && interactivePreview) { setShareState('preview'); return; }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      setShareState('copied');
    } catch { setShareState('failed'); }
  };
  return (
    <PreviewEditRegion editing={editing} target={{ kind: 'socials' }} label="Edit social links"><div className="profile-socials-wrap">
      <div className={`profile-socials profile-socials-${theme.socialIconStyle || 'circle'}`}>
        {profile.socials.map((social, index) => (
          <ProfileLink key={`${social.platform}-${index}`} profile={profile} preview={preview} interactivePreview={interactivePreview} destination={social.url}
            linkId={`social-${social.platform}`} className="profile-social" aria-label={`${social.platform}${social.handle ? `: ${social.handle}` : ''}`}
            style={{ color: theme.socialIconColor || (theme.socialIconStyle === 'colored' ? PLATFORM_COLORS[social.platform] || 'var(--profile-ink)' : 'var(--profile-ink)') }}>
            <SocialIcon platform={social.platform} size={20} />
          </ProfileLink>
        ))}
        <button type="button" className="profile-social" onClick={share} disabled={preview && !interactivePreview} aria-label="Copy profile link">
          {shareState === 'copied' || shareState === 'preview' ? <CheckCircle size={20} /> : <ShareNetwork size={20} />}
        </button>
      </div>
      <span className="profile-feedback" role="status">{shareState === 'copied' ? 'Profile link copied.' : shareState === 'preview' ? 'Preview only — not saved.' : ''}</span>
      {shareState === 'failed' && <label className="profile-copy-fallback">Copy this profile link
        <input readOnly value={shareUrl} onFocus={(event) => event.target.select()} />
      </label>}
    </div></PreviewEditRegion>
  );
}
