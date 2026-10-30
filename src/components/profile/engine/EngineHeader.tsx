import type { ReactElement } from 'react';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials, nameLength } from './EngineIdentity';
import { CanvasHeader, MotionHeader, PressHeader } from './EngineStage4Header';
import { GatherHeader, MarketHeader, PersonaHeader, ResumeHeader } from './EngineStage3Header';
import { ClubHeader, CornerHeader, IndexHeader, LaunchHeader, LearnHeader, PracticeHeader, RelayHeader } from './EngineThirdBatchHeader';
import type { FlagshipId } from './theme';

function FrameHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-frame-header" data-name-length={nameLength(props.profile.displayName)}>
    <EngineCover {...props} />
    <div className="engine-frame-intro">
      <div className="engine-frame-meta"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
      <div className="engine-identity"><EngineName {...props} /></div>
      <div className="engine-header-copy"><EngineBio {...props} /></div>
    </div>
  </header>;
}

function JournalHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-journal-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-journal-byline"><EngineAvatar {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-journal-masthead"><EngineBrand {...props} /><EngineName {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

function SoundHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-sound-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-sound-topline"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-sound-wordmark"><EngineName {...props} /></div>
    <EngineCover {...props} />
    <div className="engine-header-copy"><EngineBio {...props} /></div>
  </header>;
}

function TableHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-table-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-table-mark"><EngineBrand {...props} /><EngineAvatar {...props} /></div>
    <div className="engine-table-masthead"><EngineName {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

const HEADERS = { frame: FrameHeader, journal: JournalHeader, sound: SoundHeader, table: TableHeader,
  persona: PersonaHeader, market: MarketHeader, shelf: MarketHeader, ledger: JournalHeader, gather: GatherHeader, resume: ResumeHeader, canvas: CanvasHeader, motion: MotionHeader, press: PressHeader,
  learn: LearnHeader, index: IndexHeader, relay: RelayHeader, corner: CornerHeader, launch: LaunchHeader, club: ClubHeader, practice: PracticeHeader };

export function EngineHeader({ template, ...props }: ProfileProps & { template: FlagshipId }): ReactElement {
  const Header = HEADERS[template];
  return <Header {...props} />;
}
