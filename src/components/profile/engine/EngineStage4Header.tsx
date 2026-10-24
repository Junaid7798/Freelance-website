import type { ReactElement } from 'react';
import { useScheduleNow } from '@/lib/schedule';
import { isBlockActive } from '@/lib/types';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials } from './EngineIdentity';

function nameLength(name: string): 'long' | undefined {
  return name.trim().length > 24 ? 'long' : undefined;
}

function bioLength(bio: string): 'long' | undefined {
  return bio.trim().length > 140 ? 'long' : undefined;
}

export function CanvasHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-canvas-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-canvas-topline"><EngineBrand {...props} /><EngineHandle {...props} /></div>
    <div className="engine-canvas-masthead"><div className="engine-identity"><EngineName {...props} /></div><EngineAvatar {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

export function LearnHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-learn-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-learn-topline"><EngineBrand {...props} /><EngineHandle {...props} /></div>
    <div className="engine-learn-intro"><EngineAvatar {...props} /><div className="engine-identity"><EngineName {...props} /></div></div>
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

function IndexLedger({ profile }: ProfileProps): ReactElement | null {
  const now = useScheduleNow(profile.blocks);
  const entries = profile.blocks.filter(block => ['link', 'bento_card', 'whatsapp_chat', 'map_location', 'tour_date'].includes(block.type) && isBlockActive(block, now)).length;
  if (!entries) return null;
  return <p className="engine-index-ledger"><span>Entries</span><b>{String(entries).padStart(2, '0')}</b></p>;
}

export function IndexHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-index-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-index-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineAvatar {...props} /></div>
    <div className="engine-identity"><EngineName {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    <EngineCover {...props} />
    <IndexLedger {...props} />
  </header>;
}

export function PressHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-press-header" data-name-length={nameLength(props.profile.displayName)} data-bio-length={bioLength(props.profile.bio)}>
    <div className="engine-press-plate">
      <div className="engine-press-topline"><EngineBrand {...props} /><EngineHandle {...props} /></div>
      <div className="engine-identity"><EngineName {...props} /></div>
    </div>
    <EngineCover {...props} />
    <div className="engine-press-lede"><EngineAvatar {...props} /><div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div></div>
  </header>;
}

export function MotionHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-motion-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-motion-titlecard">
      <div className="engine-motion-topline"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /></div>
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    </div>
  </header>;
}

export function RelayHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-relay-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-relay-topline"><EngineBrand {...props} /><EngineHandle {...props} /></div>
    <div className="engine-relay-intro"><EngineAvatar {...props} /><div className="engine-identity"><EngineName {...props} /></div></div>
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

export function CornerHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-corner-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-corner-awning" aria-hidden />
    <EngineCover {...props} />
    <div className="engine-corner-sign">
      <EngineAvatar {...props} /><EngineBrand {...props} /><EngineHandle {...props} />
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    </div>
  </header>;
}

export function LaunchHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-launch-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-launch-bar">
      <EngineBrand {...props} /><EngineAvatar {...props} />
      <div className="engine-launch-id"><div className="engine-identity"><EngineName {...props} /></div></div>
      <EngineHandle {...props} />
    </div>
    <div className="engine-launch-tagline"><EngineBio {...props} /></div>
    <EngineCover {...props} />
    <div className="engine-header-copy"><EngineSocials {...props} /></div>
  </header>;
}

export function ClubHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-club-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-club-sticker">
      <div className="engine-club-topline"><EngineAvatar {...props} /><EngineBrand {...props} /><EngineHandle {...props} /></div>
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    </div>
  </header>;
}

export function PracticeHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-practice-header" data-name-length={nameLength(props.profile.displayName)} data-bio-length={bioLength(props.profile.bio)}>
    <div className="engine-practice-topline"><EngineBrand {...props} /><EngineHandle {...props} /></div>
    <div className="engine-practice-intro">
      <div className="engine-practice-copy"><div className="engine-identity"><EngineName {...props} /></div><EngineBio {...props} /><EngineSocials {...props} /></div>
      <EngineAvatar {...props} />
    </div>
    <EngineCover {...props} />
  </header>;
}
