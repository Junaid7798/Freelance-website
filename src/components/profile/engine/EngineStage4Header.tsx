import type { ReactElement } from 'react';
import { useScheduleNow } from '@/lib/schedule';
import { isBlockActive } from '@/lib/types';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineSocials } from './EngineIdentity';
import { BrandHandleTopline, HeaderCopy, HeaderIdentity, IntroHeader, nameLength } from './Stage4HeaderParts';
import { isStage4Destination } from './stage4Layout';

function bioLength(bio: string): 'long' | undefined {
  return bio.trim().length > 140 ? 'long' : undefined;
}

export function CanvasHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-canvas-header" data-name-length={nameLength(props.profile.displayName)}>
    <BrandHandleTopline {...props} className="engine-canvas-topline" />
    <div className="engine-canvas-masthead"><HeaderIdentity {...props} /><EngineAvatar {...props} /></div>
    <HeaderCopy {...props} />
    <EngineCover {...props} />
  </header>;
}

export function LearnHeader(props: Readonly<ProfileProps>): ReactElement {
  return <IntroHeader {...props} template="learn" />;
}

function IndexLedger({ profile }: Readonly<ProfileProps>): ReactElement | null {
  const now = useScheduleNow(profile.blocks);
  const entries = profile.blocks.filter(block => isStage4Destination(block) && isBlockActive(block, now)).length;
  if (!entries) return null;
  return <p className="engine-index-ledger"><span>Entries</span><b>{String(entries).padStart(2, '0')}</b></p>;
}

export function IndexHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-index-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-index-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineAvatar {...props} /></div>
    <HeaderIdentity {...props} />
    <HeaderCopy {...props} />
    <EngineCover {...props} />
    <IndexLedger {...props} />
  </header>;
}

export function PressHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-press-header" data-name-length={nameLength(props.profile.displayName)} data-bio-length={bioLength(props.profile.bio)}>
    <div className="engine-press-plate">
      <BrandHandleTopline {...props} className="engine-press-topline" />
      <HeaderIdentity {...props} />
    </div>
    <EngineCover {...props} />
    <div className="engine-press-lede"><EngineAvatar {...props} /><HeaderCopy {...props} /></div>
  </header>;
}

export function MotionHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-motion-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-motion-titlecard">
      <div className="engine-motion-topline"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /></div>
      <HeaderIdentity {...props} />
      <HeaderCopy {...props} />
    </div>
  </header>;
}

export function RelayHeader(props: Readonly<ProfileProps>): ReactElement {
  return <IntroHeader {...props} template="relay" />;
}

export function CornerHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-corner-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-corner-awning" aria-hidden />
    <EngineCover {...props} />
    <div className="engine-corner-sign">
      <EngineAvatar {...props} /><EngineBrand {...props} /><EngineHandle {...props} />
      <HeaderIdentity {...props} />
      <HeaderCopy {...props} />
    </div>
  </header>;
}

export function LaunchHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-launch-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-launch-bar">
      <EngineBrand {...props} /><EngineAvatar {...props} />
      <div className="engine-launch-id"><HeaderIdentity {...props} /></div>
      <EngineHandle {...props} />
    </div>
    <div className="engine-launch-tagline"><EngineBio {...props} /></div>
    <EngineCover {...props} />
    <div className="engine-header-copy"><EngineSocials {...props} /></div>
  </header>;
}

export function ClubHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-club-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-club-sticker">
      <div className="engine-club-topline"><EngineAvatar {...props} /><EngineBrand {...props} /><EngineHandle {...props} /></div>
      <HeaderIdentity {...props} />
      <HeaderCopy {...props} />
    </div>
  </header>;
}

export function PracticeHeader(props: Readonly<ProfileProps>): ReactElement {
  return <header className="engine-header engine-practice-header" data-name-length={nameLength(props.profile.displayName)} data-bio-length={bioLength(props.profile.bio)}>
    <BrandHandleTopline {...props} className="engine-practice-topline" />
    <div className="engine-practice-intro">
      <div className="engine-practice-copy"><HeaderIdentity {...props} /><EngineBio {...props} /><EngineSocials {...props} /></div>
      <EngineAvatar {...props} />
    </div>
    <EngineCover {...props} />
  </header>;
}
