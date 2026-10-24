import type { ReactElement } from 'react';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials } from './EngineIdentity';

type HeaderProps = Readonly<ProfileProps>;

export function nameLength(name: string): 'long' | undefined {
  return name.trim().length > 24 ? 'long' : undefined;
}

export function HeaderIdentity(props: HeaderProps): ReactElement {
  return <div className="engine-identity"><EngineName {...props} /></div>;
}

export function HeaderCopy(props: HeaderProps): ReactElement {
  return <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>;
}

export function BrandHandleTopline({ className, ...props }: HeaderProps & { readonly className: string }): ReactElement {
  return <div className={className}><EngineBrand {...props} /><EngineHandle {...props} /></div>;
}

export function IntroHeader({ template, ...props }: HeaderProps & { readonly template: 'learn' | 'relay' }): ReactElement {
  return <header className={`engine-header engine-${template}-header`} data-name-length={nameLength(props.profile.displayName)}>
    <BrandHandleTopline {...props} className={`engine-${template}-topline`} />
    <div className={`engine-${template}-intro`}><EngineAvatar {...props} /><HeaderIdentity {...props} /></div>
    <HeaderCopy {...props} />
    <EngineCover {...props} />
  </header>;
}
