import type { AnchorHTMLAttributes, ReactElement } from 'react';
import { getSmartLinkHref, handleSmartLinkClick } from '@/lib/deepLinks';
import { CreatorProfile } from '@/lib/types';

interface ProfileLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  profile: CreatorProfile;
  destination?: string;
  linkId: string;
  preview?: boolean;
  interactivePreview?: boolean;
  sponsored?: boolean;
  preserveDestination?: boolean;
}

export function ProfileLink({ profile, destination, linkId, preview = false, interactivePreview = false, sponsored = false,
  preserveDestination = false, children, target = '_self', ...props }: ProfileLinkProps): ReactElement {
  const options = {
    appendUtm: profile.seoConfig?.appendUtmParams,
    username: profile.username,
    track: !preview,
    ...(preserveDestination ? { preserveDestination: true } : {}),
  };
  const disabled = preview && !interactivePreview;
  return (
    <a {...props} href={disabled ? '#' : getSmartLinkHref(destination, options)} target={target} rel={sponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer'} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : props.tabIndex}
      onClick={(event) => {
        if (disabled) { event.preventDefault(); return; }
        handleSmartLinkClick(event, destination || '#', linkId, options);
      }} onAuxClick={(event) => { if (disabled) event.preventDefault(); }}>
      {children}
    </a>
  );
}
