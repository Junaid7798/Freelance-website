import type { CSSProperties, ReactElement } from 'react';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { BrandMark, SafeImage } from '@/components/SafeImage';
import { getFontFamily } from '@/lib/themePresets';
import { ProfileProps } from './types';
import { SocialLinks } from './SocialLinks';

export function ProfileHeader({ profile, preview, interactivePreview }: ProfileProps): ReactElement {
  const theme = profile.themeConfig;
  const header = theme.headerLayout || (profile.archetypeId === 'editorial' ? 'hero' : 'classic');
  const alignment = theme.profileLayout || 'centered';
  const titleStyle = { fontFamily: getFontFamily(theme.titleFontFamily || theme.fontFamily) };
  const title = <>
    {profile.displayName}
    {profile.isVerified && (theme.showVerifiedBadge ?? true) && <SealCheck size={23} weight="fill" className="profile-verified" aria-label="Verified creator" />}
  </>;
  return (
    <header className={`profile-header profile-header-${header} profile-alignment-${alignment}`}>
      {(header === 'hero' || header === 'banner') && <div className="profile-cover" style={{ '--profile-cover-position': theme.bgPosition || 'center' } as CSSProperties}>
        <SafeImage src={theme.bgImageUrl || profile.avatarUrl} alt="" width={800} height={400} priority />
      </div>}
      <div className="profile-header-body">
        <BrandMark src={theme.logoUrl} large={theme.bgFromBrand === 'logo'} />
        <div className={`profile-avatar profile-avatar-${theme.avatarShape || 'circle'} profile-avatar-${theme.avatarSize || 'medium'}`}
          style={{ borderColor: theme.avatarBorderColor || theme.accentColor || 'var(--profile-line)' }}>
          <SafeImage src={profile.avatarUrl} alt={profile.displayName} priority />
        </div>
        {theme.showTitle !== false && (preview ? <p className="profile-title" style={titleStyle}>{title}</p> : <h1 style={titleStyle}>{title}</h1>)}
        {profile.username && <p className="profile-handle">@{profile.username}</p>}
        {theme.showBio !== false && <p className="profile-bio">{profile.bio}</p>}
        {theme.socialPosition !== 'below' && <SocialLinks profile={profile} preview={preview} interactivePreview={interactivePreview} />}
      </div>
    </header>
  );
}
