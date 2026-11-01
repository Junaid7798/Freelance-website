import { isTimezone } from './scheduling';

export interface TimezoneOption { value: string; label: string }

/** The zones most pages need, grouped west to east. The stored value is always the IANA name; the label only helps people find theirs. */
const COMMON_TIMEZONES: readonly TimezoneOption[] = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Pacific/Honolulu', label: 'Hawaii · Pacific/Honolulu' },
  { value: 'America/Anchorage', label: 'Alaska · America/Anchorage' },
  { value: 'America/Los_Angeles', label: 'US Pacific · America/Los_Angeles' },
  { value: 'America/Denver', label: 'US Mountain · America/Denver' },
  { value: 'America/Phoenix', label: 'Arizona · America/Phoenix' },
  { value: 'America/Chicago', label: 'US Central · America/Chicago' },
  { value: 'America/New_York', label: 'US Eastern · America/New_York' },
  { value: 'America/Toronto', label: 'Toronto · America/Toronto' },
  { value: 'America/Halifax', label: 'Atlantic Canada · America/Halifax' },
  { value: 'America/Mexico_City', label: 'Mexico City · America/Mexico_City' },
  { value: 'America/Bogota', label: 'Bogotá · America/Bogota' },
  { value: 'America/Lima', label: 'Lima · America/Lima' },
  { value: 'America/Santiago', label: 'Santiago · America/Santiago' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires · America/Argentina/Buenos_Aires' },
  { value: 'America/Sao_Paulo', label: 'São Paulo · America/Sao_Paulo' },
  { value: 'Atlantic/Reykjavik', label: 'Iceland · Atlantic/Reykjavik' },
  { value: 'Europe/London', label: 'London · Europe/London' },
  { value: 'Europe/Dublin', label: 'Dublin · Europe/Dublin' },
  { value: 'Europe/Lisbon', label: 'Lisbon · Europe/Lisbon' },
  { value: 'Europe/Paris', label: 'Paris · Europe/Paris' },
  { value: 'Europe/Berlin', label: 'Berlin · Europe/Berlin' },
  { value: 'Europe/Madrid', label: 'Madrid · Europe/Madrid' },
  { value: 'Europe/Rome', label: 'Rome · Europe/Rome' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam · Europe/Amsterdam' },
  { value: 'Europe/Stockholm', label: 'Stockholm · Europe/Stockholm' },
  { value: 'Europe/Athens', label: 'Athens · Europe/Athens' },
  { value: 'Europe/Istanbul', label: 'Istanbul · Europe/Istanbul' },
  { value: 'Europe/Moscow', label: 'Moscow · Europe/Moscow' },
  { value: 'Africa/Lagos', label: 'Lagos · Africa/Lagos' },
  { value: 'Africa/Cairo', label: 'Cairo · Africa/Cairo' },
  { value: 'Africa/Nairobi', label: 'Nairobi · Africa/Nairobi' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg · Africa/Johannesburg' },
  { value: 'Asia/Dubai', label: 'Dubai · Asia/Dubai' },
  { value: 'Asia/Karachi', label: 'Karachi · Asia/Karachi' },
  { value: 'Asia/Kolkata', label: 'India · Asia/Kolkata' },
  { value: 'Asia/Dhaka', label: 'Dhaka · Asia/Dhaka' },
  { value: 'Asia/Bangkok', label: 'Bangkok · Asia/Bangkok' },
  { value: 'Asia/Jakarta', label: 'Jakarta · Asia/Jakarta' },
  { value: 'Asia/Singapore', label: 'Singapore · Asia/Singapore' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong · Asia/Hong_Kong' },
  { value: 'Asia/Shanghai', label: 'China · Asia/Shanghai' },
  { value: 'Asia/Manila', label: 'Manila · Asia/Manila' },
  { value: 'Asia/Seoul', label: 'Seoul · Asia/Seoul' },
  { value: 'Asia/Tokyo', label: 'Tokyo · Asia/Tokyo' },
  { value: 'Australia/Perth', label: 'Perth · Australia/Perth' },
  { value: 'Australia/Adelaide', label: 'Adelaide · Australia/Adelaide' },
  { value: 'Australia/Sydney', label: 'Sydney · Australia/Sydney' },
  { value: 'Pacific/Auckland', label: 'Auckland · Pacific/Auckland' },
];

/** The select's options. A saved zone that is not on the list stays selectable, first, so opening Settings never rewrites it. */
export function timezoneOptions(current: string): TimezoneOption[] {
  if (!current || COMMON_TIMEZONES.some(option => option.value === current)) return [...COMMON_TIMEZONES];
  return [{ value: current, label: isTimezone(current) ? current : `${current} (not recognised)` }, ...COMMON_TIMEZONES];
}
