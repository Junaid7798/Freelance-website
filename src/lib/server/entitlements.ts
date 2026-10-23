import type { CreatorProfile } from '../types';
import { liveCheckoutOpen } from '../billing/liveCheckout';
import { normalizeHandle } from '../handles';
import type { PlanGrant } from '../planGrant';
import { getDatabase } from './database';
import { HttpError } from './http';

const LINK_TYPES = new Set(['link', 'bento_card']);
const TRIAL_LENGTH_MS = 14 * 24 * 60 * 60 * 1000;

type EntitlementRow = { tier: string; status: string; source: string; endsAt: string | null };

function countBlocks(profile: CreatorProfile | null, types: Set<string>): number {
  return profile?.blocks.filter((block) => types.has(block.type)).length ?? 0;
}

function paidSignature(profile: CreatorProfile | null): string {
  const pixels = profile?.pixelConfig || {};
  const seo = profile?.seoConfig || {};
  const filled = Object.entries(pixels).filter((entry) => typeof entry[1] === 'string' && entry[1].trim());
  return JSON.stringify({
    pixels: Object.fromEntries(filled),
    seo: { metaTitle: seo.metaTitle || '', metaDescription: seo.metaDescription || '', ogImageUrl: seo.ogImageUrl || '' },
  });
}

function scheduleSignature(profile: CreatorProfile | null): string {
  const rows = (profile?.blocks || []).filter((block) => block.scheduleStart || block.scheduleEnd)
    .map((block) => [block.id, block.scheduleStart || '', block.scheduleEnd || '']);
  return JSON.stringify(rows);
}

function unexpired(endsAt: string | null): boolean {
  if (!endsAt) return true;
  const ends = Date.parse(endsAt);
  return Number.isFinite(ends) && ends > Date.now();
}

function entitlementRow(handle: string): EntitlementRow | undefined {
  const username = normalizeHandle(handle);
  if (!username) return undefined;
  const row = getDatabase().prepare('SELECT tier, status, source, ends_at FROM entitlements WHERE username = ?').get(username) as { tier?: string; status?: string; source?: string; ends_at?: string | null } | undefined;
  if (!row || typeof row.tier !== 'string' || typeof row.status !== 'string') return undefined;
  return {
    tier: row.tier,
    status: row.status,
    source: typeof row.source === 'string' && row.source ? row.source : 'manual',
    endsAt: typeof row.ends_at === 'string' && row.ends_at ? row.ends_at : null,
  };
}

export function trialsOpen(): boolean {
  return liveCheckoutOpen();
}

export function freeLinkFloor(): number {
  return trialsOpen() ? 7 : 15;
}

export function freeSubscriberCap(): number {
  return trialsOpen() ? 5 : 25;
}

export function planGrantFor(handle: string): PlanGrant {
  const row = entitlementRow(handle);
  if (!row || row.status !== 'active' || !unexpired(row.endsAt)) return 'free';
  if (row.tier === 'lifetime' || row.source === 'dodo') return 'paid';
  if (row.source === 'trial' && row.tier === 'pro') return 'trial';
  if (row.tier === 'pro') return 'gift';
  return 'free';
}

export function isPaidPlan(handle: string): boolean {
  const row = entitlementRow(handle);
  return Boolean(row && row.status === 'active' && (row.tier === 'pro' || row.tier === 'lifetime') && unexpired(row.endsAt));
}

export function sqliteProfileIsPro(handle: string): boolean {
  return isPaidPlan(handle);
}

export function mailEligible(handle: string): boolean {
  const grant = planGrantFor(handle);
  return grant === 'paid' || grant === 'trial';
}

export function notificationEmail(handle: string): string | null {
  const username = normalizeHandle(handle);
  if (!username || !mailEligible(username)) return null;
  const row = getDatabase().prepare('SELECT notify_email FROM entitlements WHERE username = ?').get(username);
  return typeof row?.notify_email === 'string' && row.notify_email.includes('@') ? row.notify_email : null;
}

export function grantFirstPublishTrial(username: string): void {
  if (!trialsOpen()) return;
  const handle = normalizeHandle(username);
  if (!handle) return;
  const existing = getDatabase().prepare('SELECT username FROM entitlements WHERE username = ?').get(handle);
  if (existing) return;
  const endsAt = new Date(Date.now() + TRIAL_LENGTH_MS).toISOString();
  getDatabase().prepare(`INSERT INTO entitlements (username, tier, status, source, ends_at, notify_email)
    VALUES (?, 'pro', 'active', 'trial', ?, null)`).run(handle, endsAt);
}

export function presentPlan(profile: CreatorProfile): CreatorProfile {
  const row = entitlementRow(profile.username);
  const planGrant = planGrantFor(profile.username);
  const planStatus = planGrant === 'paid' && row?.tier === 'lifetime' ? 'lifetime'
    : planGrant === 'free' ? 'free' : 'pro';
  return { ...profile, planStatus, planGrant, trialEndsAt: planGrant === 'trial' && row?.endsAt ? row.endsAt : '', isVerified: false };
}

export function retainFreePaidFields<T extends CreatorProfile>(previous: CreatorProfile | null, next: T, pro: boolean): T {
  if (pro || paidSignature(next) === paidSignature(previous)) return next;
  const seo = previous?.seoConfig || {};
  return {
    ...next,
    pixelConfig: previous?.pixelConfig || {},
    seoConfig: { ...(next.seoConfig || {}), metaTitle: seo.metaTitle || '', metaDescription: seo.metaDescription || '', ogImageUrl: seo.ogImageUrl || '' },
  };
}

export function assertFreeProfileChange(previous: CreatorProfile | null, next: CreatorProfile, pro: boolean): void {
  if (pro) return;
  const floor = freeLinkFloor();
  if (countBlocks(next, LINK_TYPES) > Math.max(floor, countBlocks(previous, LINK_TYPES))) {
    throw new HttpError(403, `Free profiles support up to ${floor} destination links. Upgrade this profile to add more.`);
  }
  if (countBlocks(next, new Set(['lead_capture'])) > Math.max(1, countBlocks(previous, new Set(['lead_capture'])))) {
    throw new HttpError(403, 'Free profiles support one newsletter block. Upgrade this profile to add more.');
  }
  if (paidSignature(next) !== paidSignature(previous)) throw new HttpError(403, 'Upgrade this profile to change tracking pixels or custom SEO.');
  if (scheduleSignature(next) !== scheduleSignature(previous)) {
    throw new HttpError(403, 'Upgrade this profile to add or change scheduled visibility. Existing schedules remain protected.');
  }
  if ((next.importedFrom || '') !== (previous?.importedFrom || '')) throw new HttpError(403, 'Linktree import is included with Pro.');
}

export function assertSingleFreePublication(owner: string, username: string, previousUsername: string | null, publishingNew: boolean, pro: boolean): void {
  if (pro || !publishingNew) return;
  const other = getDatabase().prepare('SELECT username FROM profiles WHERE owner = ? AND published IS NOT NULL AND username != ? AND username != ?')
    .get(owner, username, previousUsername || username);
  if (other) throw new HttpError(403, 'Your account already has a published Free profile. Upgrade this profile to publish it.');
}
