export interface HoursRow { days: string; open: string; close: string }

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MINUTES_PER_HOUR = 60;

function parseMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * MINUTES_PER_HOUR + minutes;
}

function coveredDays(label: string): number[] {
  const lower = label.toLowerCase();
  if (/7\s*days|every\s*day|daily|all\s*week/.test(lower)) return DAYS.map((_, index) => index);
  const range = lower.match(/\b(sun|mon|tue|wed|thu|fri|sat)\w*\s*[–—-]\s*(sun|mon|tue|wed|thu|fri|sat)/);
  if (!range) return DAYS.flatMap((day, index) => new RegExp(`\\b${day}`).test(lower) ? [index] : []);
  const start = DAYS.indexOf(range[1]);
  const end = DAYS.indexOf(range[2]);
  const length = (end - start + DAYS.length) % DAYS.length + 1;
  return Array.from({ length }, (_, offset) => (start + offset) % DAYS.length);
}

export function validTimeZone(timeZone = 'UTC'): string {
  try {
    new Intl.DateTimeFormat('en', { timeZone }).format();
    return timeZone;
  } catch {
    return 'UTC';
  }
}

export function businessTime(now: Date, timeZone = 'UTC'): { day: number; minutes: number; label: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: validTimeZone(timeZone), weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes): string => parts.find((part) => part.type === type)?.value ?? '';
  const hours = Number(get('hour'));
  const minutes = Number(get('minute'));
  return { day: DAYS.indexOf(get('weekday').toLowerCase()), minutes: hours * MINUTES_PER_HOUR + minutes, label: `${get('hour')}:${get('minute')}` };
}

export function isOpenDuring(rows: HoursRow[] | undefined, now: Date, timeZone = 'UTC'): boolean {
  if (!rows?.length || !Number.isFinite(now.getTime())) return false;
  const { day, minutes } = businessTime(now, timeZone);
  const previousDay = (day + DAYS.length - 1) % DAYS.length;
  return rows.some((row) => {
    const open = parseMinutes(row.open);
    const close = parseMinutes(row.close);
    if (open == null || close == null || close === open) return false;
    const days = coveredDays(row.days);
    if (close > open) return days.includes(day) && minutes >= open && minutes < close;
    return (days.includes(day) && minutes >= open) || (days.includes(previousDay) && minutes < close);
  });
}
