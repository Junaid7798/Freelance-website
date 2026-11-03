import 'server-only';
import type { CreatorProfile } from '../types';
import { findStoredProfile } from './profiles';
import { recordFunnel } from './funnel';

/**
 * Was this page already published before the save? Unknown (a read failed, or the stored page is unreadable) answers
 * true, so a doubtful case is never counted as a first publish.
 */
export async function wasAlreadyPublished(profile: CreatorProfile, owner: string, sourceHandle: string | undefined): Promise<boolean> {
  try {
    const stored = await findStoredProfile(profile.id, owner, sourceHandle ? [sourceHandle, profile.username] : [profile.username]);
    if (stored.kind === 'none') return false;
    return stored.kind === 'readable' ? stored.editor.published : true;
  } catch { return true; }
}

/** Counts `published` once per page: only a save that asked to publish, ended published, and started unpublished. */
export function countFirstPublish(asked: boolean, alreadyPublished: boolean, nowPublished: boolean): boolean {
  if (!asked || alreadyPublished || !nowPublished) return false;
  recordFunnel('published');
  return true;
}
