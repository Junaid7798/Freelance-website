'use client';

import type { CreatorProfile } from './types';
import { isRecord } from './handles';
import { validateProfile } from './validation/profile';
import { parseRecoveryScope, type RecoveryScope } from './browserRecoveryScope';
import { STUDIO_WRITER_HEADER, STUDIO_WRITER_VERSION } from './studioWriter';

export interface EditorProfileResult {
  profile: CreatorProfile | null;
  revision: number;
  published: boolean;
  isPublishedVersion: boolean;
  canEdit: boolean;
  layoutCommerceWritesEnabled: boolean;
  /** True only when this server accepts freeform (version 2) layouts. Missing or malformed means false. */
  builderLayout: boolean;
  /** True when the stored page layout failed validation and the profile is served without it; saving replaces that layout. */
  layoutDegraded: boolean;
  recoveryScope?: RecoveryScope;
}

export class ProfileApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code?: string) { super(message); }
}

export type HandleCheckResult = 'available' | 'taken' | 'error';

async function result(response: Response): Promise<EditorProfileResult> {
  const data: unknown = await response.json();
  if (!isRecord(data)) throw new Error('The server returned an invalid response.');
  if (!response.ok) throw new ProfileApiError(typeof data.error === 'string' ? data.error : typeof data.message === 'string' ? data.message : 'Could not save your profile.', response.status, typeof data.code === 'string' ? data.code : undefined);
  const recoveryScope = parseRecoveryScope(data.recoveryScope) ?? undefined;
  if (data.recoveryScope !== undefined && !recoveryScope) throw new Error('The server returned an invalid recovery scope.');
  return { profile: data.profile ? validateProfile(data.profile) : null, revision: Number(data.revision) || 0,
    published: data.published === true, isPublishedVersion: data.isPublishedVersion === true, canEdit: data.canEdit === true,
    layoutCommerceWritesEnabled: data.layoutCommerceWritesEnabled === true, builderLayout: data.builderLayout === true, layoutDegraded: data.layoutDegraded === true, recoveryScope };
}

export async function loadEditorProfile(username?: string): Promise<EditorProfileResult> {
  const query = username ? `?handle=${encodeURIComponent(username)}` : '';
  return result(await fetch(`/api/profiles${query}`, { cache: 'no-store' }));
}

export async function checkHandleAvailability(handle: string, profileId: string, signal?: AbortSignal): Promise<HandleCheckResult> {
  const query = new URLSearchParams({ check: handle, profileId });
  try {
    const response = await fetch(`/api/profiles?${query.toString()}`, { cache: 'no-store', signal });
    if (response.status === 429 || response.status >= 500) return 'error';
    const data: unknown = await response.json();
    if (!isRecord(data) || !response.ok) return 'error';
    return data.available === true ? 'available' : 'taken';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'error';
    return 'error';
  }
}

export async function saveRemoteProfile(profile: CreatorProfile, options: { publish: boolean; revision: number; expectedRecoveryScope?: RecoveryScope; sourceHandle?: string }): Promise<EditorProfileResult & { profile: CreatorProfile }> {
  const saved = await result(await fetch('/api/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json', [STUDIO_WRITER_HEADER]: String(STUDIO_WRITER_VERSION) }, body: JSON.stringify({ profile, ...options }) }));
  if (!saved.profile) throw new Error('The server did not return your saved profile.');
  return { ...saved, profile: saved.profile };
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.set('image', file);
  const response = await fetch('/api/assets', { method: 'POST', body: form });
  const data: unknown = await response.json();
  if (!isRecord(data) || !response.ok || typeof data.url !== 'string') throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not upload your image.');
  return data.url;
}
