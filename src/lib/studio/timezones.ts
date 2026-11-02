import { isTimezone } from './scheduling';

export interface TimezoneOption { value: string; label: string }

/** The zones most pages need, grouped west to east, one "IANA name = place" per line. The stored value is always the IANA name; the label puts the place first so people find theirs. */
const COMMON_ZONES = `
Pacific/Honolulu = Hawaii
America/Anchorage = Alaska
America/Los_Angeles = US Pacific
America/Denver = US Mountain
America/Phoenix = Arizona
America/Chicago = US Central
America/New_York = US Eastern
America/Toronto = Toronto
America/Halifax = Atlantic Canada
America/Mexico_City = Mexico City
America/Bogota = Bogotá
America/Lima = Lima
America/Santiago = Santiago
America/Argentina/Buenos_Aires = Buenos Aires
America/Sao_Paulo = São Paulo
Atlantic/Reykjavik = Iceland
Europe/London = London
Europe/Dublin = Dublin
Europe/Lisbon = Lisbon
Europe/Paris = Paris
Europe/Berlin = Berlin
Europe/Madrid = Madrid
Europe/Rome = Rome
Europe/Amsterdam = Amsterdam
Europe/Stockholm = Stockholm
Europe/Athens = Athens
Europe/Istanbul = Istanbul
Europe/Moscow = Moscow
Africa/Lagos = Lagos
Africa/Cairo = Cairo
Africa/Nairobi = Nairobi
Africa/Johannesburg = Johannesburg
Asia/Dubai = Dubai
Asia/Karachi = Karachi
Asia/Kolkata = India
Asia/Dhaka = Dhaka
Asia/Bangkok = Bangkok
Asia/Jakarta = Jakarta
Asia/Singapore = Singapore
Asia/Hong_Kong = Hong Kong
Asia/Shanghai = China
Asia/Manila = Manila
Asia/Seoul = Seoul
Asia/Tokyo = Tokyo
Australia/Perth = Perth
Australia/Adelaide = Adelaide
Australia/Sydney = Sydney
Pacific/Auckland = Auckland
`;

const COMMON_TIMEZONES: readonly TimezoneOption[] = [
  { value: 'UTC', label: 'UTC' },
  ...COMMON_ZONES.trim().split(/\r?\n/).map((line): TimezoneOption => {
    const [value, place] = line.split(' = ');
    return { value, label: `${place} · ${value}` };
  }),
];

/** The select's options. A saved zone that is not on the list stays selectable, first, so opening Settings never rewrites it. */
export function timezoneOptions(current: string): TimezoneOption[] {
  if (!current || COMMON_TIMEZONES.some(option => option.value === current)) return [...COMMON_TIMEZONES];
  return [{ value: current, label: isTimezone(current) ? current : `${current} (not recognised)` }, ...COMMON_TIMEZONES];
}

/** Older IANA names that browsers still report, mapped to the name the list uses. Display only: the stored value is never rewritten. */
const LEGACY_ZONES: Readonly<Record<string, string>> = {
  'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Dacca': 'Asia/Dhaka', 'Asia/Macao': 'Asia/Macau', 'Asia/Thimbu': 'Asia/Thimphu', 'Asia/Ujung_Pandang': 'Asia/Makassar',
  'Asia/Ulan_Bator': 'Asia/Ulaanbaatar', 'Asia/Chongqing': 'Asia/Shanghai', 'Asia/Harbin': 'Asia/Shanghai', 'Asia/Istanbul': 'Europe/Istanbul',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Godthab': 'America/Nuuk',
  'Europe/Kiev': 'Europe/Kyiv', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'Pacific/Truk': 'Pacific/Chuuk', 'Pacific/Ponape': 'Pacific/Pohnpei',
  'Africa/Asmera': 'Africa/Asmara', 'Australia/Canberra': 'Australia/Sydney', 'Australia/ACT': 'Australia/Sydney',
  'US/Pacific': 'America/Los_Angeles', 'US/Mountain': 'America/Denver', 'US/Central': 'America/Chicago', 'US/Eastern': 'America/New_York',
  'US/Alaska': 'America/Anchorage', 'US/Hawaii': 'Pacific/Honolulu',
};

/** The name to show for a saved zone. Unknown names come back unchanged. */
export function displayTimezone(value: string): string {
  const canonical = Object.hasOwn(LEGACY_ZONES, value) ? LEGACY_ZONES[value] : value;
  return isTimezone(canonical) ? canonical : value;
}
