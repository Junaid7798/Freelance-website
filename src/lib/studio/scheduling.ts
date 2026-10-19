export function isTimezone(value: string): boolean {
  try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; }
  catch { return false; }
}

export function toLocalInput(value: string | undefined, timezone: string): string {
  if (!value || !isTimezone(timezone)) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric',
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const part = (name: Intl.DateTimeFormatPartTypes): string => parts.find(item => item.type === name)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

export function toUtc(value: string, timezone: string): string | undefined {
  if (!value) return undefined;
  if (!isTimezone(timezone)) throw new Error('Enter a valid timezone before scheduling.');
  const wallTime = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(wallTime)) throw new Error('Enter a valid date and time.');
  let estimate = wallTime;
  for (let pass = 0; pass < 3; pass++) {
    const represented = Date.parse(`${toLocalInput(new Date(estimate).toISOString(), timezone)}:00Z`);
    estimate += wallTime - represented;
  }
  const result = new Date(estimate).toISOString();
  if (toLocalInput(result, timezone) !== value) throw new Error('This time does not exist because clocks change. Choose another time.');
  return result;
}
