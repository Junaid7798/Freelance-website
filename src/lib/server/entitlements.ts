import type { CreatorProfile } from '../types';
import { normalizeHandle } from '../handles';
import { getDatabase } from './database';
import { HttpError } from './http';

const LINK_TYPES = new Set(['link', 'bento_card']);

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

export function sqliteProfileIsPro(handle: string): boolean {
  const username = normalizeHandle(handle);
  if (!username) return false;
  const row = getDatabase().prepare('SELECT tier, status FROM entitlements WHERE username = ?').get(username);
  return row?.tier === 'pro' && row?.status === 'active';
}

export function notificationEmail(handle: string): string | null {
  const username = normalizeHandle(handle);
  if (!username || !sqliteProfileIsPro(username)) return null;
  const row = getDatabase().prepare('SELECT notify_email FROM entitlements WHERE username = ?').get(username);
  return typeof row?.notify_email === 'string' && row.notify_email.includes('@') ? row.notify_email : null;
}

export function grantProfilePro(handle: string, notifyEmail?: string): void {
  const username = normalizeHandle(handle);
  if (!username) throw new HttpError(400, 'Choose a valid profile handle.');
  getDatabase().prepare(`INSERT INTO entitlements (username, tier, status, notify_email) VALUES (?, 'pro', 'active', ?)
    ON CONFLICT(username) DO UPDATE SET tier = 'pro', status = 'active', notify_email = excluded.notify_email`)
    .run(username, notifyEmail || null);
}

export function presentPlan(profile: CreatorProfile): CreatorProfile {
  return { ...profile, planStatus: sqliteProfileIsPro(profile.username) ? 'pro' : 'free', isVerified: false };
}

export function assertFreeProfileChange(previous: CreatorProfile | null, next: CreatorProfile, pro: boolean): void {
  if (pro) return;
  if (countBlocks(next, LINK_TYPES) > Math.max(15, countBlocks(previous, LINK_TYPES))) {
    throw new HttpError(403, 'Free profiles support up to 15 destination links. Upgrade this profile to add more.');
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
