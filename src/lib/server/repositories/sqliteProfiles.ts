import type { CreatorProfile } from '../../types';
import { FLAGSHIP_PROFILES } from '../../mockData';
import { normalizeHandle } from '../../handles';
import { validateProfile, validateStoredProfile } from '../../validation/profile';
import { getDatabase } from '../database';
import { assertFreeProfileChange, assertSingleFreePublication, grantFirstPublishTrial, presentPlan, retainFreePaidFields, sqliteProfileIsPro } from '../entitlements';
import { HttpError } from '../http';
import { publicProfileDocument } from '../publicProjection';
import { syncPublishedAssets } from '../publishedAssets';
import type { EditorProfile, ProfileRepository, PublishedHandle, StoredProfileState } from './types';

const FLAGSHIP_USERNAMES = new Set(Object.values(FLAGSHIP_PROFILES).map((profile) => profile.username.toLowerCase()));
const MAX_PUBLISHED_HANDLES = 5000;

function storedProfile(value: unknown): CreatorProfile | null {
  if (typeof value !== 'string') return null;
  try { return validateProfile(JSON.parse(value) as unknown); }
  catch { return null; }
}

/** For reading only: a profile invalid only because of its page layout is served without it. Saves keep using the strict reader. */
function readableProfile(value: unknown): { profile: CreatorProfile; layoutDegraded: boolean } | null {
  if (typeof value !== 'string') return null;
  try {
    const read = validateStoredProfile(JSON.parse(value) as unknown);
    if (read.layoutDegraded) console.warn(`[profile-read] The stored page layout of profile ${read.profile.id} failed validation; it is served without the layout until it is repaired.`);
    return read;
  } catch { return null; }
}

async function getPublishedProfile(handle: string): Promise<CreatorProfile | null> {
  const username = normalizeHandle(handle);
  if (!username) return null;
  const row = getDatabase().prepare('SELECT published FROM profiles WHERE username = ?').get(username);
  if (row) {
    const published = readableProfile(row.published)?.profile;
    return published ? publicProfileDocument(presentPlan(published)) : null;
  }
  const flagship = Object.values(FLAGSHIP_PROFILES).find((profile) => profile.username.toLowerCase() === username);
  return flagship ? publicProfileDocument(presentPlan(flagship)) : null;
}

async function listPublishedHandles(limit: number): Promise<PublishedHandle[]> {
  const capped = Math.min(Math.max(1, limit), MAX_PUBLISHED_HANDLES);
  const rows = getDatabase().prepare(`
    SELECT username, updated_at FROM profiles
    WHERE published IS NOT NULL AND trim(published) != ''
    ORDER BY updated_at DESC LIMIT ?
  `).all(capped) as { username: string; updated_at: string }[];
  return rows
    .map((row) => ({ username: String(row.username), updatedAt: String(row.updated_at) }))
    .filter((row) => !FLAGSHIP_USERNAMES.has(row.username.toLowerCase()));
}

async function getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile> {
  const db = getDatabase();
  const username = handle ? normalizeHandle(handle) : null;
  if (handle && !username) throw new HttpError(400, 'Choose a valid profile handle.');
  const row = username
    ? db.prepare('SELECT * FROM profiles WHERE username = ?').get(username)
    : db.prepare('SELECT * FROM profiles WHERE owner = ? ORDER BY updated_at DESC LIMIT 1').get(owner);
  if (!row) return { profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true };
  const owns = row.owner === owner;
  const raw = owns ? row.draft : row.published;
  const read = readableProfile(raw);
  return { profile: read ? presentPlan(read.profile) : null,
    revision: owns ? Number(row.revision) : 0, published: Boolean(row.published),
    isPublishedVersion: typeof row.published === 'string' && raw === row.published, canEdit: owns,
    ...(read?.layoutDegraded ? { layoutDegraded: true } : {}) };
}

async function findStoredProfile(profileId: string, owner: string, handles: readonly string[]): Promise<StoredProfileState> {
  const db = getDatabase();
  const strict = (row: Record<string, unknown>): StoredProfileState => {
    const profile = storedProfile(row.draft);
    return profile ? { kind: 'readable', editor: { profile: presentPlan(profile), revision: Number(row.revision), published: Boolean(row.published),
      isPublishedVersion: typeof row.published === 'string' && row.draft === row.published, canEdit: true } } : { kind: 'unreadable' };
  };
  // Match on the stored id so a renamed page is found whatever handle the writer reports; json_valid guards rows that are not JSON at all.
  const byId = db.prepare(`SELECT * FROM profiles WHERE owner = ? AND CASE WHEN json_valid(draft) THEN json_extract(draft, '$.id') END = ? ORDER BY updated_at DESC LIMIT 1`).get(owner, profileId);
  if (byId) return strict(byId);
  // A row this owner holds at a hinted handle whose draft is not even JSON has no readable id, so it cannot be ruled out.
  for (const handle of new Set(handles.flatMap(item => normalizeHandle(item) || []))) {
    const row = db.prepare('SELECT * FROM profiles WHERE username = ? AND owner = ?').get(handle, owner);
    if (row && !(typeof row.draft === 'string' && isValidJson(row.draft))) return { kind: 'unreadable' };
  }
  return { kind: 'none' };
}

function isValidJson(value: string): boolean {
  try { JSON.parse(value); return true; }
  catch { return false; }
}

async function saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile> {
  let clean = { ...validateProfile(profile), planStatus: 'free' as const, planGrant: undefined, trialEndsAt: '', isVerified: false };
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const target = db.prepare('SELECT * FROM profiles WHERE username = ?').get(clean.username);
    if (target && target.owner !== owner) throw new HttpError(403, 'This handle belongs to another creator. Choose a different handle.');
    const targetDraft = target ? storedProfile(target.draft) : null;
    if (target && !targetDraft) throw new HttpError(409, 'This profile could not be read. Reload before saving again.');
    if (targetDraft && targetDraft.id !== clean.id) throw new HttpError(409, 'This handle already has a page. Open that profile or choose another handle.');
    const previous = target || db.prepare("SELECT * FROM profiles WHERE owner = ? AND json_extract(draft, '$.id') = ? ORDER BY updated_at DESC LIMIT 1").get(owner, clean.id);
    const previousDraft = previous ? storedProfile(previous.draft) : null;
    if (previous && !previousDraft) throw new HttpError(409, 'This profile could not be read. Reload before saving again.');
    if (previous && Number(previous.revision) !== revision) throw new HttpError(409, 'This profile changed in another tab. Reload before saving again.');
    const pro = sqliteProfileIsPro(clean.username) || Boolean(previous && sqliteProfileIsPro(String(previous.username)));
    clean = retainFreePaidFields(previousDraft, clean, pro);
    assertFreeProfileChange(previousDraft, clean, pro);
    assertSingleFreePublication(owner, clean.username, previous ? String(previous.username) : null, publish && !previous?.published, pro);
    const nextRevision = previous ? Number(previous.revision) + 1 : 1;
    const serialized = JSON.stringify(clean);
    const publishedDocument = typeof previous?.published === 'string' ? storedProfile(previous.published) : null;
    if (typeof previous?.published === 'string' && !publishedDocument) throw new HttpError(409, 'The published page could not be read. Reload before saving again.');
    const existingPublication = publishedDocument ? { ...publishedDocument, username: clean.username } : null;
    const published = publish ? serialized : existingPublication ? JSON.stringify(existingPublication) : null;
    db.prepare(`INSERT INTO profiles (username, owner, draft, published, revision, updated_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET
      draft = excluded.draft, published = excluded.published, revision = excluded.revision, updated_at = excluded.updated_at`)
      .run(clean.username, owner, serialized, published, nextRevision, new Date().toISOString());
    if (previous && previous.username !== clean.username) {
      db.prepare('UPDATE leads SET username = ? WHERE username = ?').run(clean.username, String(previous.username));
      db.prepare('UPDATE entitlements SET username = ? WHERE username = ?').run(clean.username, String(previous.username));
      db.prepare('DELETE FROM profiles WHERE username = ? AND owner = ?').run(String(previous.username), owner);
    }
    if (publish && !previous?.published) grantFirstPublishTrial(clean.username);
    syncPublishedAssets(clean.username, published ? JSON.parse(published) : null);
    if (previous && previous.username !== clean.username) syncPublishedAssets(String(previous.username), null);
    db.exec('COMMIT');
    return { profile: presentPlan(clean), revision: nextRevision, published: Boolean(published),
      isPublishedVersion: serialized === published, canEdit: true };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

async function isUsernameAvailable(handle: string, owner: string, profileId: string): Promise<boolean> {
  const username = normalizeHandle(handle);
  if (!username) return false;
  const row = getDatabase().prepare('SELECT owner, draft FROM profiles WHERE username = ?').get(username) as { owner: string; draft: string } | undefined;
  if (row) {
    if (row.owner === owner) {
      const draft = storedProfile(row.draft);
      if (draft?.id === profileId) return true;
    }
    return false;
  }
  if (Object.values(FLAGSHIP_PROFILES).some((profile) => profile.username === username)) return false;
  return true;
}

export const sqliteProfiles: ProfileRepository = {
  getPublishedProfile, listPublishedHandles, getEditorProfile, findStoredProfile, saveEditorProfile, isUsernameAvailable,
};
