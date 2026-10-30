import type { CSSProperties, ReactElement } from 'react';
import { BrandMark, SafeImage } from '@/components/SafeImage';
import { PreviewEditRegion } from '../PreviewEditRegion';
import { SocialLinks } from '../SocialLinks';
import type { ProfileProps } from '../types';
import { resolveProfileCover } from '../presentation';
import { useEngineImage } from '../engine/useEngineImage';

function Avatar(props: ProfileProps): ReactElement | null {
  const { profile, editing } = props;
  const image = useEngineImage(profile.avatarUrl);
  if (!image.source && !editing && !profile.displayName) return null;
  const style = profile.themeConfig.avatarBorderColor !== undefined ? { borderColor: profile.themeConfig.avatarBorderColor } : undefined;
  return <PreviewEditRegion editing={editing} target={{ kind: 'avatar' }} label="Edit profile photo" className="visual-avatar-edit">
    <div className={`visual-avatar visual-avatar-${profile.themeConfig.avatarShape || 'circle'} visual-avatar-${profile.themeConfig.avatarSize || 'medium'}`} style={style}>
      {image.source ? <SafeImage src={image.source} alt={profile.displayName} priority onError={image.onError} imageRef={image.imageRef} /> : <span aria-hidden>{profile.displayName.slice(0, 1).toUpperCase()}</span>}
    </div>
  </PreviewEditRegion>;
}

function Cover(props: ProfileProps): ReactElement | null {
  const cover = resolveProfileCover(props.profile);
  const ownedCover = cover.source === 'explicit' || cover.source === 'background';
  const image = useEngineImage(cover.visible && ownedCover ? cover.url : undefined);
  if (!cover.visible || !ownedCover || !image.source) return null;
  return <div className="visual-cover-edit">
    <PreviewEditRegion editing={props.editing} target={{ kind: 'cover' }} label="Edit cover image">
      <div className="visual-cover" style={{ '--visual-cover-position': props.profile.themeConfig.bgPosition || 'center' } as CSSProperties}>
        <SafeImage src={image.source} alt="" width={1400} height={700} priority onError={image.onError} imageRef={image.imageRef} />
      </div>
    </PreviewEditRegion>
  </div>;
}

function Name(props: ProfileProps): ReactElement | null {
  if (props.profile.themeConfig.showTitle === false) return null;
  const title = <>{props.profile.displayName}{props.profile.isVerified && props.profile.themeConfig.showVerifiedBadge !== false
    && <span className="visual-verified" aria-label="Verified creator">✓</span>}</>;
  return <PreviewEditRegion editing={props.editing} target={{ kind: 'name' }} label={`Edit name${props.profile.displayName ? `: ${props.profile.displayName}` : ''}`}>
    {props.preview ? <p className="visual-name">{title}</p> : <h1 className="visual-name">{title}</h1>}
  </PreviewEditRegion>;
}

function Bio(props: ProfileProps): ReactElement | null {
  if (props.profile.themeConfig.showBio === false || (!props.profile.bio && !props.editing)) return null;
  return <PreviewEditRegion editing={props.editing} target={{ kind: 'bio' }} label="Edit bio">
    <p className="visual-bio">{props.profile.bio || 'Add a little about you'}</p>
  </PreviewEditRegion>;
}

function Identity(props: ProfileProps): ReactElement {
  const { profile } = props;
  return <div className="visual-identity">
    {profile.themeConfig.logoUrl && <BrandMark src={profile.themeConfig.logoUrl} large={profile.themeConfig.bgFromBrand === 'logo'} />}
    <Avatar {...props} />
    {profile.username && <p className="visual-handle">@{profile.username}</p>}
    <Name {...props} />
    <Bio {...props} />
    {profile.themeConfig.socialPosition !== 'below' && <SocialLinks {...props} />}
  </div>;
}

function SignalHeader(props: ProfileProps): ReactElement {
  const { profile } = props;
  return <header className="visual-header visual-signal-header">
    <div className="visual-signal-topline"><Avatar {...props} /><Cover {...props} /></div>
    <div className="visual-identity">
      {profile.themeConfig.logoUrl && <BrandMark src={profile.themeConfig.logoUrl} large={profile.themeConfig.bgFromBrand === 'logo'} />}
      {profile.username && <p className="visual-handle">@{profile.username}</p>}
      <Name {...props} /><Bio {...props} />
      {profile.themeConfig.socialPosition !== 'below' && <SocialLinks {...props} />}
    </div>
  </header>;
}

function ReliefHeader(props: ProfileProps): ReactElement {
  return <header className="visual-header visual-relief-header"><div className="visual-relief-well"><Identity {...props} /></div><Cover {...props} /></header>;
}

function MallowHeader(props: ProfileProps): ReactElement {
  return <header className="visual-header visual-mallow-header"><div className="visual-mallow-identity"><Avatar {...props} /><div><IdentityText {...props} /></div></div><Cover {...props} /></header>;
}

function IdentityText(props: ProfileProps): ReactElement {
  const { profile } = props;
  return <div className="visual-identity-text">
    {profile.themeConfig.logoUrl && <BrandMark src={profile.themeConfig.logoUrl} />}
    {profile.username && <p className="visual-handle">@{profile.username}</p>}
    <Name {...props} /><Bio {...props} />
    {profile.themeConfig.socialPosition !== 'below' && <SocialLinks {...props} />}
  </div>;
}

function LensHeader(props: ProfileProps): ReactElement {
  return <header className="visual-header visual-lens-header"><div className="visual-lens-byline"><Avatar {...props} />
    <div className="visual-lens-details">{props.profile.username && <p className="visual-handle">@{props.profile.username}</p>}
      {props.profile.themeConfig.socialPosition !== 'below' && <SocialLinks {...props} />}</div>
    {props.profile.themeConfig.logoUrl && <BrandMark src={props.profile.themeConfig.logoUrl} />}</div>
    <Name {...props} /><Bio {...props} /><Cover {...props} />
  </header>;
}

export function VisualHeader(props: ProfileProps & { designId: string }): ReactElement {
  switch (props.designId) {
    case 'signal:v1': return <SignalHeader {...props} />;
    case 'relief:v1': return <ReliefHeader {...props} />;
    case 'mallow:v1': return <MallowHeader {...props} />;
    default: return <LensHeader {...props} />;
  }
}
