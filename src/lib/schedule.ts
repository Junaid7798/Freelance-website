'use client';

import { useEffect, useState } from 'react';
import { ProfileBlock } from './types';

const MAX_TIMEOUT = 2_147_483_647;
const NO_BLOCKS: ProfileBlock[] = [];

export function getNextScheduleTransition(blocks: ProfileBlock[], now: number): number | undefined {
  const transitions = blocks.filter((block) => block.isActive).flatMap((block) => [block.scheduleStart, block.scheduleEnd])
    .filter((value): value is string => Boolean(value)).map(Date.parse).filter((value) => Number.isFinite(value) && value > now);
  return transitions.length ? Math.min(...transitions) : undefined;
}

export function useScheduleNow(blocks: ProfileBlock[] = NO_BLOCKS): number | undefined {
  const [now, setNow] = useState<number>();
  const scheduleKey = blocks.filter((block) => block.isActive && (block.scheduleStart || block.scheduleEnd))
    .map((block) => `${block.scheduleStart ?? ''}|${block.scheduleEnd ?? ''}`).join(',');

  useEffect(() => {
    if (!scheduleKey) return;
    const scheduled = scheduleKey.split(',').flatMap((value) => value.split('|')).filter(Boolean).map(Date.parse);
    let timer: ReturnType<typeof setTimeout>;
    const update = (): void => {
      clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const next = scheduled.filter((time) => Number.isFinite(time) && time > current).sort((a, b) => a - b)[0];
      if (next != null) timer = setTimeout(update, Math.min(MAX_TIMEOUT, Math.max(1, next - current)));
    };
    const visible = (): void => { if (!document.hidden) update(); };
    timer = setTimeout(update, 0);
    document.addEventListener('visibilitychange', visible);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', visible); };
  }, [scheduleKey]);
  return scheduleKey ? now : undefined;
}
