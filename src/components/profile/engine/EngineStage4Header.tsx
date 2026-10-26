import type { ReactElement } from 'react';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials, nameLength } from './EngineIdentity';

export function CanvasHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-canvas-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-canvas-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-canvas-intro">
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-canvas-side"><EngineAvatar {...props} /><div className="engine-header-copy"><EngineBio {...props} /></div></div>
    </div>
    <EngineCover {...props} />
  </header>;
}

export function MotionHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-motion-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-motion-titlecard">
      <div className="engine-motion-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-motion-credit"><EngineAvatar {...props} /><div className="engine-header-copy"><EngineBio {...props} /></div></div>
    </div>
  </header>;
}

export function PressHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-press-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-press-dateline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-press-masthead"><EngineName {...props} /></div>
    <div className="engine-press-lede"><EngineAvatar {...props} /><div className="engine-header-copy"><EngineBio {...props} /></div></div>
    <EngineCover {...props} />
  </header>;
}
