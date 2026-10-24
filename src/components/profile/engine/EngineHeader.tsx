import type { ReactElement } from 'react';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials } from './EngineIdentity';
import { GatherHeader, MarketHeader, PersonaHeader, ResumeHeader } from './EngineStage3Header';
import { CanvasHeader, ClubHeader, CornerHeader, IndexHeader, LaunchHeader, LearnHeader, MotionHeader, PracticeHeader, PressHeader, RelayHeader } from './EngineStage4Header';
import type { FlagshipId } from './theme';

function FrameHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-frame-header">
    <EngineCover {...props} />
    <div className="engine-frame-intro">
      <div className="engine-identity"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /><EngineName {...props} /></div>
      <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    </div>
  </header>;
}

function JournalHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-journal-header">
    <div className="engine-journal-byline"><EngineAvatar {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-journal-masthead"><EngineBrand {...props} /><EngineName {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

function SoundHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-sound-header">
    <div className="engine-sound-topline"><EngineBrand {...props} /><EngineAvatar {...props} /><EngineHandle {...props} /></div>
    <div className="engine-sound-wordmark"><EngineName {...props} /></div>
    <EngineCover {...props} />
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
  </header>;
}

function TableHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-table-header">
    <div className="engine-table-mark"><EngineBrand {...props} /><EngineAvatar {...props} /></div>
    <div className="engine-table-masthead"><EngineName {...props} /><EngineHandle {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /><EngineSocials {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

const HEADERS = { frame: FrameHeader, journal: JournalHeader, sound: SoundHeader, table: TableHeader,
  persona: PersonaHeader, market: MarketHeader, gather: GatherHeader, resume: ResumeHeader,
  canvas: CanvasHeader, learn: LearnHeader, index: IndexHeader, press: PressHeader, motion: MotionHeader,
  relay: RelayHeader, corner: CornerHeader, launch: LaunchHeader, club: ClubHeader, practice: PracticeHeader };

export function EngineHeader({ template, ...props }: ProfileProps & { template: FlagshipId }): ReactElement {
  const Header = HEADERS[template];
  return <Header {...props} />;
}
