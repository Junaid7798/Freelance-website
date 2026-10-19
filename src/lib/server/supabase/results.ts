import { isRecord } from '../../handles';
import { validateProfile } from '../../validation/profile';
import { HttpError } from '../http';
import type { EditorProfile, Subscriber } from '../repositories/types';

export function databaseError(error: { code?: string; message?: string } | null): void {
  if (!error) return;
  const matched = /^PT(400|401|403|404|409)$/.exec(error.code || '');
  if (matched) throw new HttpError(Number(matched[1]), error.message?.slice(0, 250) || 'This action could not be completed.');
  if (error.code === '23505') throw new HttpError(409, 'This address is already in use. Please choose another.');
  throw new HttpError(503, 'The shared data service is unavailable. Please retry shortly.');
}

export function editorResult(value: unknown): EditorProfile {
  if (!isRecord(value) || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0
    || typeof value.published !== 'boolean' || typeof value.isPublishedVersion !== 'boolean' || typeof value.canEdit !== 'boolean') throw new HttpError(503, 'The shared data service returned an invalid profile.');
  return { profile: value.profile === null ? null : validateProfile(value.profile), revision: Number(value.revision),
    published: value.published, isPublishedVersion: value.isPublishedVersion, canEdit: value.canEdit };
}

export function subscriberResults(value: unknown): Subscriber[] {
  if (!Array.isArray(value)) throw new HttpError(503, 'The shared data service returned an invalid audience.');
  return value.map(item => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.username !== 'string' || typeof item.email !== 'string' || typeof item.capturedAt !== 'string') throw new HttpError(503, 'The shared data service returned an invalid subscriber.');
    return { id: item.id, username: item.username, email: item.email, capturedAt: item.capturedAt };
  });
}
