import { publicDataClient, privilegedDataClient } from '@/lib/auth/server';
import { FLAGSHIP_PROFILES } from '../../mockData';
import { isRecord, normalizeHandle } from '../../handles';
import { validateProfile, validateStoredProfile } from '../../validation/profile';
import { HttpError } from '../http';
import type { CreatorProfile } from '../../types';
import type { EditorProfile, ProfileRepository, PublishedHandle, StoredProfileState } from '../repositories/types';
import { dataPrincipal, type DataPrincipal } from './principal';
import { databaseError, editorEnvelope, editorResult, warnLayoutDegraded } from './results';
import { toJson } from './databaseTypes';

const FLAGSHIP_USERNAMES = new Set(Object.values(FLAGSHIP_PROFILES).map((profile) => profile.username.toLowerCase()));
const MAX_PUBLISHED_HANDLES = 5000;

type PublishedRow = { handle: string; published_at: string };

async function listPublishedHandles(limit: number): Promise<PublishedHandle[]> {
  const capped = Math.min(Math.max(1, limit), MAX_PUBLISHED_HANDLES);
  const client = privilegedDataClient() as ReturnType<typeof privilegedDataClient> & {
    from: (table: 'published_profiles') => { select: (columns: string) => { order: (column: string, options: { ascending: boolean }) => { limit: (count: number) => Promise<{ data: PublishedRow[] | null; error: unknown }> } } };
  };
  const { data, error } = await client.from('published_profiles').select('handle, published_at').order('published_at', { ascending: false }).limit(capped);
  databaseError(error as { code?: string; message?: string } | null);
  return (data || [])
    .map((row) => ({ username: String(row.handle), updatedAt: String(row.published_at) }))
    .filter((row) => !FLAGSHIP_USERNAMES.has(row.username.toLowerCase()));
}

async function readEditorDocument(actor: DataPrincipal, handle: string | undefined): Promise<unknown> {
  const result = actor.userId
    ? await actor.client.rpc('account_get_editor_profile', { p_handle: handle || undefined })
    : await actor.client.rpc('legacy_get_editor_profile', { p_owner_hash: actor.legacyHash || '', p_handle: handle || undefined });
  databaseError(result.error);
  return result.data;
}

export const supabaseProfiles: ProfileRepository = {
  listPublishedHandles,
  async getPublishedProfile(handle: string): Promise<CreatorProfile | null> {
    const clean = normalizeHandle(handle);
    if (!clean) return null;
    const { data, error } = await publicDataClient().rpc('get_published_profile', { p_handle: clean });
    databaseError(error);
    if (data === null) return null;
    try {
      const read = validateStoredProfile(data);
      if (read.layoutDegraded) warnLayoutDegraded(read.profile.id);
      return read.profile;
    }
    catch { return null; }
  },
  async getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile> {
    const clean = handle ? normalizeHandle(handle) : undefined;
    if (handle && !clean) throw new HttpError(400, 'Choose a valid profile handle.');
    return editorResult(await readEditorDocument(await dataPrincipal(owner), clean || undefined));
  },
  async findStoredProfile(profileId: string, owner: string, handles: readonly string[]): Promise<StoredProfileState> {
    const actor = await dataPrincipal(owner);
    // There is no lookup by id in the database, so try the hinted handles and then the account's latest page; match on the stored id.
    const hinted = new Set<string>();
    for (const handle of handles) { const clean = normalizeHandle(handle); if (clean) hinted.add(clean); }
    const candidates: (string | undefined)[] = [...hinted];
    candidates.push(undefined);
    for (const candidate of candidates) {
      const envelope = editorEnvelope(await readEditorDocument(actor, candidate));
      if (!envelope.canEdit || envelope.profile === null) continue;
      const storedId = isRecord(envelope.profile) ? envelope.profile.id : undefined;
      if (typeof storedId === 'string' && storedId !== profileId) continue;
      try {
        const profile = validateProfile(envelope.profile);
        if (profile.id === profileId) return { kind: 'readable', editor: { ...envelope, profile } };
      } catch { return { kind: 'unreadable' }; }
    }
    return { kind: 'none' };
  },
  async isUsernameAvailable(handle: string, owner: string, profileId: string): Promise<boolean> {
    const clean = normalizeHandle(handle);
    if (!clean) return false;
    const editor = await this.getEditorProfile(clean, owner);
    if (editor.profile) {
      if (editor.canEdit && editor.profile.id === profileId) return true;
      return false;
    }
    const published = await this.getPublishedProfile(clean);
    if (published) return false;
    if (FLAGSHIP_USERNAMES.has(clean.toLowerCase())) return false;
    return true;
  },
  async saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile> {
    if (!Number.isSafeInteger(revision) || revision < 0) throw new HttpError(400, 'Invalid profile revision.');
    const clean = { ...validateProfile(profile), planStatus: 'free' as const, isVerified: false };
    const actor = await dataPrincipal(owner);
    const args = { p_profile: toJson(clean), p_publish: publish, p_revision: revision };
    const result = actor.userId
      ? await privilegedDataClient().rpc('account_save_editor_profile', { ...args, p_user_id: actor.userId })
      : await actor.client.rpc('legacy_save_editor_profile', { ...args, p_owner_hash: actor.legacyHash || '' });
    databaseError(result.error);
    return editorResult(result.data);
  },
};
