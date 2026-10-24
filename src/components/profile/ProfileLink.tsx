import type { AnchorHTMLAttributes, ReactElement } from 'react';
import { getSmartLinkHref, handleSmartLinkClick } from '@/lib/deepLinks';
import { CreatorProfile } from '@/lib/types';

interface ProfileLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  profile: CreatorProfile;
  destination?: string;
  linkId: string;
  preview?: boolean;
  interactivePreview?: boolean;
}

export function ProfileLink({ profile, destination, linkId, preview = false, interactivePreview = false, children, target = '_self', ...props }: ProfileLinkProps): ReactElement {
  const options = { appendUtm: profile.seoConfig?.appendUtmParams, username: profile.username, track: !preview };
  const disabled = preview && !interactivePreview;
  return (
    <a {...props} href={disabled ? '#' : getSmartLinkHref(destination, options)} target={target} rel="noopener noreferrer" aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : props.tabIndex}
      onClick={(event) => {
        if (disabled) { event.preventDefault(); return; }
        handleSmartLinkClick(event, destination || '#', linkId, options);
      }} onAuxClick={(event) => { if (disabled) event.preventDefault(); }}>
      {children}
    </a>
  );
}
