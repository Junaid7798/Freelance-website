import { publicDataClient, privilegedDataClient } from '@/lib/auth/server';
import { normalizeHandle } from '../../handles';
import { validateProfile } from '../../validation/profile';
import { HttpError } from '../http';
import type { CreatorProfile } from '../../types';
import type { EditorProfile, ProfileRepository } from '../repositories/types';
import { dataPrincipal } from './principal';
import { databaseError, editorResult } from './results';
import { toJson } from './databaseTypes';

export const supabaseProfiles: ProfileRepository = {
  async getPublishedProfile(handle: string): Promise<CreatorProfile | null> {
    const clean = normalizeHandle(handle);
    if (!clean) return null;
    const { data, error } = await publicDataClient().rpc('get_published_profile', { p_handle: clean });
    databaseError(error);
    if (data === null) return null;
    try { return validateProfile(data); }
    catch { return null; }
  },
  async getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile> {
    const clean = handle ? normalizeHandle(handle) : undefined;
    if (handle && !clean) throw new HttpError(400, 'Choose a valid profile handle.');
    const actor = await dataPrincipal(owner);
    const result = actor.userId
      ? await actor.client.rpc('account_get_editor_profile', { p_handle: clean || undefined })
      : await actor.client.rpc('legacy_get_editor_profile', { p_owner_hash: actor.legacyHash || '', p_handle: clean || undefined });
    databaseError(result.error);
    return editorResult(result.data);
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
