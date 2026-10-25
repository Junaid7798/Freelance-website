import type { CSSProperties, ReactElement } from 'react';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { BrandMark, SafeImage } from '@/components/SafeImage';
import { safeImageUrl } from '@/lib/urlSafety';
import { PreviewEditRegion } from '../PreviewEditRegion';
import { SocialLinks } from '../SocialLinks';
import type { ProfileProps } from '../types';
import { useEngineImage } from './useEngineImage';

/** Marks long display names so each template can scale its wordmark instead of stacking many lines. */
export function nameLength(name: string): 'long' | 'xlong' | undefined {
  const length = name.trim().length;
  return length > 40 ? 'xlong' : length > 24 ? 'long' : undefined;
}

export function EngineAvatar({ profile, editing }: ProfileProps): ReactElement | null {
  const theme = profile.themeConfig;
  const image = useEngineImage(profile.avatarUrl);
  if (!image.source && !editing) return null;
  return <PreviewEditRegion editing={editing} target={{ kind: 'avatar' }} label="Edit profile photo" className="engine-avatar-edit">
    <div className={`engine-avatar engine-avatar-${theme.avatarShape || 'circle'} engine-avatar-${theme.avatarSize || 'medium'}`}
      style={{ borderColor: theme.avatarBorderColor || 'var(--profile-line)' }}>
      {image.source ? <SafeImage src={image.source} alt={profile.displayName} priority onError={image.onError} imageRef={image.imageRef} /> : <span aria-hidden>{profile.displayName.slice(0, 1)}</span>}
    </div>
  </PreviewEditRegion>;
}

export function EngineName({ profile, preview, editing }: ProfileProps): ReactElement | null {
  if (profile.themeConfig.showTitle === false) return null;
  const title = <>{profile.displayName}{profile.isVerified && profile.themeConfig.showVerifiedBadge !== false
    && <SealCheck size={22} weight="fill" className="engine-verified" aria-label="Verified creator" />}</>;
  return <PreviewEditRegion editing={editing} target={{ kind: 'name' }} label={`Edit name${profile.displayName ? `: ${profile.displayName}` : ''}`}>
    {preview ? <p className="engine-name">{title}</p> : <h1 className="engine-name">{title}</h1>}
  </PreviewEditRegion>;
}

export function EngineBio({ profile, editing }: ProfileProps): ReactElement | null {
  if (profile.themeConfig.showBio === false || (!profile.bio && !editing)) return null;
  return <PreviewEditRegion editing={editing} target={{ kind: 'bio' }} label="Edit bio">
    <p className="engine-bio">{profile.bio || 'Add a little about you'}</p>
  </PreviewEditRegion>;
}

export function EngineBrand({ profile }: ProfileProps): ReactElement | null {
  if (!safeImageUrl(profile.themeConfig.logoUrl)) return null;
  return <div className="engine-brand"><BrandMark src={profile.themeConfig.logoUrl} large={profile.themeConfig.bgFromBrand === 'logo'} /></div>;
}

export function EngineSocials(props: ProfileProps): ReactElement | null {
  if (props.profile.themeConfig.socialPosition === 'below') return null;
  return <SocialLinks {...props} />;
}

export function EngineHandle({ profile }: ProfileProps): ReactElement | null {
  return profile.username ? <p className="engine-handle">@{profile.username}</p> : null;
}

export function EngineCover({ profile, editing }: ProfileProps): ReactElement | null {
  const theme = profile.themeConfig;
  const image = useEngineImage(theme.coverImageUrl ?? theme.bgImageUrl);
  if (theme.headerLayout === 'classic' || !image.source) return null;
  return <figure className="engine-cover" style={{ '--engine-cover-position': theme.bgPosition || 'center' } as CSSProperties}>
    <PreviewEditRegion editing={editing} target={{ kind: 'cover' }} label="Edit cover image" className="engine-cover-edit">
      <SafeImage src={image.source} alt="" width={1400} height={900} priority onError={image.onError} imageRef={image.imageRef} />
    </PreviewEditRegion>
  </figure>;
}
