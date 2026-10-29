import type { ReactElement } from 'react';
import { useScheduleNow } from '@/lib/schedule';
import { isBlockActive } from '@/lib/types';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineSocials } from './EngineIdentity';
import { BrandHandleTopline, HeaderCopy, HeaderIdentity, IntroHeader, nameLength } from './Stage4HeaderParts';
import { isStage4Destination } from './stage4Layout';

type HeaderProps = Readonly<ProfileProps>;

function bioLength(bio: string): 'long' | undefined {
  return bio.trim().length > 140 ? 'long' : undefined;
}

export function LearnHeader(props: HeaderProps): ReactElement {
  return <IntroHeader {...props} template="learn" />;
}

function IndexLedger({ profile }: HeaderProps): ReactElement | null {
  const now = useScheduleNow(profile.blocks);
  const entries = profile.blocks.filter(block => isStage4Destination(block) && isBlockActive(block, now)).length;
  if (!entries) return null;
  return <p className="engine-index-ledger"><span>Entries</span><b>{String(entries).padStart(2, '0')}</b></p>;
}

export function IndexHeader(props: HeaderProps): ReactElement {
  return <header className="engine-header engine-index-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-index-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineAvatar {...props} /></div>
    <HeaderIdentity {...props} />
    <HeaderCopy {...props} />
    <EngineCover {...props} />
    <IndexLedger {...props} />
  </header>;
}

export function RelayHeader(props: HeaderProps): ReactElement {
  return <IntroHeader {...props} template="relay" />;
}

export function CornerHeader(props: HeaderProps): ReactElement {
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

export function LaunchHeader(props: HeaderProps): ReactElement {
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

export function ClubHeader(props: HeaderProps): ReactElement {
  return <header className="engine-header engine-club-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-club-sticker">
      <div className="engine-club-topline"><EngineAvatar {...props} /><EngineBrand {...props} /><EngineHandle {...props} /></div>
      <HeaderIdentity {...props} />
      <HeaderCopy {...props} />
    </div>
  </header>;
}

export function PracticeHeader(props: HeaderProps): ReactElement {
  return <header className="engine-header engine-practice-header" data-name-length={nameLength(props.profile.displayName)} data-bio-length={bioLength(props.profile.bio)}>
    <BrandHandleTopline {...props} className="engine-practice-topline" />
    <div className="engine-practice-intro">
      <div className="engine-practice-copy"><HeaderIdentity {...props} /><EngineBio {...props} /><EngineSocials {...props} /></div>
      <EngineAvatar {...props} />
    </div>
    <EngineCover {...props} />
  </header>;
}
