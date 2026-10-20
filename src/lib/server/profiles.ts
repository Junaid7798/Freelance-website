import type { CreatorProfile } from '../types';
import { selectRepositories } from './repositories/select';
import type { EditorProfile, PublishedHandle } from './repositories/types';

export type { EditorProfile, PublishedHandle } from './repositories/types';

export async function getPublishedProfile(handle: string): Promise<CreatorProfile | null> {
  return selectRepositories().profiles.getPublishedProfile(handle);
}

export async function listPublishedHandles(limit = 5000): Promise<PublishedHandle[]> {
  return selectRepositories().profiles.listPublishedHandles(limit);
}

export async function getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile> {
  return selectRepositories().profiles.getEditorProfile(handle, owner);
}

export async function saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile> {
  return selectRepositories().profiles.saveEditorProfile(profile, owner, publish, revision);
}

export async function isUsernameAvailable(handle: string, owner: string, profileId: string): Promise<boolean> {
  return selectRepositories().profiles.isUsernameAvailable(handle, owner, profileId);
}
