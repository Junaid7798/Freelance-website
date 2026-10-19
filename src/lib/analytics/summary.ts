import { isRecord, normalizeHandle } from '../handles';

export interface TrafficDay { day: string; views: number; clicks: number }
export interface TrafficLink { blockId: string; clicks: number }
export interface TrafficGroup { label: string; count: number }
export interface TrafficSummary {
  handle: string; days: number; asOf: string; views: number; clicks: number; ctr: number;
  daily: TrafficDay[]; links: TrafficLink[]; browsers: TrafficGroup[]; devices: TrafficGroup[]; countries: TrafficGroup[];
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Invalid traffic count.');
  return value;
}

export function decodeSummary(value: unknown): TrafficSummary {
  if (!isRecord(value) || !normalizeHandle(value.handle) || ![1, 7, 30].includes(Number(value.days))
    || typeof value.asOf !== 'string' || !Number.isFinite(Date.parse(value.asOf))
    || !Array.isArray(value.daily) || value.daily.length > 30 || !Array.isArray(value.links) || value.links.length > 100) throw new Error('The traffic service returned an invalid summary.');
  const daily = value.daily.map((item: unknown): TrafficDay => {
    if (!isRecord(item) || typeof item.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.day)) throw new Error('Invalid traffic day.');
    return { day: item.day, views: count(item.views), clicks: count(item.clicks) };
  });
  const links = value.links.map((item: unknown): TrafficLink => {
    if (!isRecord(item) || typeof item.blockId !== 'string' || item.blockId.length > 100) throw new Error('Invalid traffic link.');
    return { blockId: item.blockId, clicks: count(item.clicks) };
  });
  const views = daily.reduce((total, day) => total + day.views, 0);
  const clicks = daily.reduce((total, day) => total + day.clicks, 0);
  return { handle: String(value.handle), days: Number(value.days), asOf: value.asOf, daily, links, views, clicks,
    ctr: views ? Math.round(clicks / views * 10_000) / 100 : 0,
    browsers: groups(value.browsers), devices: groups(value.devices), countries: groups(value.countries) };
}

function groups(value: unknown): TrafficGroup[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 20) throw new Error('The traffic service returned an invalid summary.');
  return value.map((item: unknown): TrafficGroup => {
    if (!isRecord(item) || typeof item.label !== 'string' || item.label.length > 40) throw new Error('Invalid traffic audience.');
    return { label: item.label, count: count(item.count) };
  });
}
