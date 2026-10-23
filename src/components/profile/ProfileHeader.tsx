import type { CSSProperties, ReactElement } from 'react';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { BrandMark, SafeImage } from '@/components/SafeImage';
import { getFontFamily } from '@/lib/themePresets';
import { ProfileProps } from './types';
import { SocialLinks } from './SocialLinks';
import { PreviewEditRegion } from './PreviewEditRegion';
import { getPresentation, resolveProfileCover } from './presentation';

export function ProfileHeader({ profile, preview, interactivePreview, editing }: ProfileProps): ReactElement {
  const theme = profile.themeConfig;
  const cover = resolveProfileCover(profile);
  const header = cover.header;
  const presentation = getPresentation(theme.presentation);
  const showAvatar = !presentation || Boolean(profile.avatarUrl) || Boolean(editing);
  const alignment = theme.profileLayout || 'centered';
  const titleStyle = { fontFamily: getFontFamily(theme.titleFontFamily || theme.fontFamily) };
  const title = <>
    {profile.displayName}
    {profile.isVerified && (theme.showVerifiedBadge ?? true) && <SealCheck size={23} weight="fill" className="profile-verified" aria-label="Verified creator" />}
  </>;
  return (
    <header className={`profile-header profile-header-${header} profile-alignment-${alignment}`}
      data-cover-source={presentation ? cover.source : undefined} data-cover-visible={presentation && cover.visible || undefined}>
      {cover.visible && <div className="profile-cover" style={{ '--profile-cover-position': theme.bgPosition || 'center' } as CSSProperties}>
        <PreviewEditRegion editing={editing} target={{ kind: 'cover' }} label="Edit cover image" className="profile-edit-cover">
          {theme.coverImageUrl !== '' && <SafeImage src={cover.url} alt="" width={800} height={400} priority />}
        </PreviewEditRegion>
      </div>}
      <div className="profile-header-body">
        <BrandMark src={theme.logoUrl} large={theme.bgFromBrand === 'logo'} />
        {showAvatar && <PreviewEditRegion editing={editing} target={{ kind: 'avatar' }} label="Edit profile photo" className="profile-edit-avatar"><div className={`profile-avatar profile-avatar-${theme.avatarShape || 'circle'} profile-avatar-${theme.avatarSize || 'medium'}`}
          style={{ borderColor: theme.avatarBorderColor || theme.accentColor || 'var(--profile-line)' }}>
          <SafeImage src={profile.avatarUrl} alt={profile.displayName} priority />
        </div></PreviewEditRegion>}
        {theme.showTitle !== false && <PreviewEditRegion editing={editing} target={{ kind: 'name' }} label={`Edit name${profile.displayName ? `: ${profile.displayName}` : ''}`}>
          {preview ? <p className="profile-title" style={titleStyle}>{title}</p> : <h1 style={titleStyle}>{title}</h1>}
        </PreviewEditRegion>}
        {profile.username && <p className="profile-handle">@{profile.username}</p>}
        {theme.showBio !== false && <PreviewEditRegion editing={editing} target={{ kind: 'bio' }} label="Edit bio"><p className="profile-bio">{profile.bio || (editing ? 'Add a little about you' : '')}</p></PreviewEditRegion>}
        {theme.socialPosition !== 'below' && <SocialLinks profile={profile} preview={preview} interactivePreview={interactivePreview} editing={editing} />}
      </div>
    </header>
  );
}
