import type { CreatorProfile } from '../types';
import { selectRepositories } from './repositories/select';
import type { EditorProfile } from './repositories/types';

export type { EditorProfile } from './repositories/types';

export async function getPublishedProfile(handle: string): Promise<CreatorProfile | null> {
  return selectRepositories().profiles.getPublishedProfile(handle);
}

export async function getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile> {
  return selectRepositories().profiles.getEditorProfile(handle, owner);
}

export async function saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile> {
  return selectRepositories().profiles.saveEditorProfile(profile, owner, publish, revision);
}
