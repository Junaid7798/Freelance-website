'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { Clock } from '@phosphor-icons/react/dist/csr/Clock';
import { businessTime, isOpenDuring, validTimeZone } from '@/lib/hours';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileBlock } from '@/lib/types';
import { ProfileProps } from './types';

const MINUTE_MS = 60_000;

/** Visitors read "Open now" in the business's own timezone; a raw clock or the UTC default is never shown to them. */
function engineZoneLabel(zone: string): string {
  return `${zone.split('/').pop()?.replace(/_/g, ' ')} time`;
}

export function BusinessHours({ profile, block, engine = false }: ProfileProps & { block: ProfileBlock; engine?: boolean }): ReactElement {
  const [now, setNow] = useState<Date | null>(null);
  const zone = validTimeZone(profile.timezone);
  const rows = block.metadata?.operatingHours;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = (): void => {
      const instant = Date.now();
      setNow(new Date(instant));
      timer = setTimeout(update, MINUTE_MS - instant % MINUTE_MS);
    };
    timer = setTimeout(update, 0);
    return () => clearTimeout(timer);
  }, []);
  const openNow = now && rows?.length ? isOpenDuring(rows, now, zone) : null;
  return (
    <section className="profile-card" style={getButtonInlineStyle(profile.themeConfig)}>
      <h2 className="profile-card-title"><Clock size={20} /> {block.title}</h2>
      {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
      {rows?.length ? <>
        {engine ? zone !== 'UTC' && <p className="profile-business-status" aria-live="polite" suppressHydrationWarning>
          {openNow === null ? '' : `${openNow ? 'Open now' : 'Closed now'} · ${engineZoneLabel(zone)}`}
        </p> : <p className="profile-business-status" aria-live="polite" suppressHydrationWarning>
          {openNow === null ? 'Business hours' : openNow ? 'Open now' : 'Closed now'}
          {' · '}{now ? businessTime(now, zone).label : '--:--'} {zone}
        </p>}
        <dl className="profile-hours">{rows.map((row, index) => <div key={`${row.days}-${index}`}>
          <dt>{row.days}</dt><dd>{row.open}–{row.close}</dd>
        </div>)}</dl>
      </> : <p className="profile-form-note">Hours have not been provided.</p>}
    </section>
  );
}
