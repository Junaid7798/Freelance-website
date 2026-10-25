import type { ReactElement } from 'react';
import { useScheduleNow } from '@/lib/schedule';
import { isBlockActive } from '@/lib/types';
import { safeImageUrl } from '@/lib/urlSafety';
import type { ProfileProps } from '../types';
import { EngineAvatar, EngineBio, EngineBrand, EngineCover, EngineHandle, EngineName, EngineSocials } from './EngineIdentity';

function nameLength(name: string): 'long' | undefined {
  return name.trim().length > 24 ? 'long' : undefined;
}

export function PersonaHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-persona-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-persona-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-persona-intro">
      <div className="engine-persona-copy engine-identity"><EngineAvatar {...props} /><EngineName {...props} />
        <div className="engine-header-copy"><EngineBio {...props} /></div>
      </div>
      <EngineCover {...props} />
    </div>
  </header>;
}

export function MarketHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-market-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-market-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /><EngineAvatar {...props} /></div>
    <div className="engine-identity"><EngineName {...props} /></div>
    <div className="engine-header-copy"><EngineBio {...props} /></div>
    <EngineCover {...props} />
  </header>;
}

function readableDate(date: string): string {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : undefined;
  if (!parsed || !Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) return date;
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function GatherEventMetadata({ profile }: ProfileProps): ReactElement | null {
  const now = useScheduleNow(profile.blocks);
  const event = profile.blocks.filter(block => block.type === 'tour_date' && isBlockActive(block, now))
    .sort((left, right) => left.sortOrder - right.sortOrder)[0];
  const metadata = event?.metadata;
  const location = [metadata?.venue, metadata?.city].filter(Boolean).join(' · ');
  if (!metadata?.date && !location) return null;
  return <div className="engine-event-meta">
    {metadata?.date && <time dateTime={metadata.date}>{readableDate(metadata.date)}</time>}
    {location && <p>{location}</p>}
  </div>;
}

export function GatherHeader(props: ProfileProps): ReactElement {
  return <header className="engine-header engine-gather-header" data-name-length={nameLength(props.profile.displayName)}>
    <div className="engine-gather-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /><EngineAvatar {...props} /></div>
    <div className="engine-identity"><EngineName {...props} /></div>
    <GatherEventMetadata {...props} />
    <EngineCover {...props} />
    <div className="engine-header-copy"><EngineBio {...props} /></div>
  </header>;
}

export function ResumeHeader(props: ProfileProps): ReactElement {
  const { profile, editing } = props;
  const monogram = !safeImageUrl(profile.avatarUrl) && !editing && profile.themeConfig.showTitle !== false ? Array.from(profile.displayName.trim())[0] : undefined;
  return <header className="engine-header engine-resume-header" data-name-length={nameLength(profile.displayName)}>
    <div className="engine-resume-topline"><EngineBrand {...props} /><EngineHandle {...props} /><EngineSocials {...props} /></div>
    <div className="engine-resume-intro">
      <div className="engine-identity"><EngineName {...props} /></div><EngineAvatar {...props} />
      {monogram && <div className="engine-resume-monogram" aria-hidden>{monogram}</div>}
    </div>
    <div className="engine-header-copy"><EngineBio {...props} /></div>
    <EngineCover {...props} />
  </header>;
}
