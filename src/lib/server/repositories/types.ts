import type { CreatorProfile } from '../../types';
import type { WaitlistInput } from '../../waitlist';

export interface EditorProfile {
  profile: CreatorProfile | null;
  revision: number;
  published: boolean;
  isPublishedVersion: boolean;
  canEdit: boolean;
  /** Set when the stored page layout failed validation and the profile is served without it; never write such a profile back. */
  layoutDegraded?: boolean;
}

/**
 * What the older-writer protection finds for a profile id: nothing stored, a fully valid stored profile, or a stored
 * profile this server cannot validate (so it must not be overwritten by a writer that cannot see what is stored).
 */
export type StoredProfileState =
  | { kind: 'none' }
  | { kind: 'readable'; editor: EditorProfile }
  | { kind: 'unreadable' };

export interface Subscriber {
  id: string;
  username: string;
  email: string;
  capturedAt: string;
}

export interface StoredImage {
  bytes: Uint8Array;
  mime: string;
  isPublic?: boolean;
}

export interface PublishedHandle {
  username: string;
  updatedAt: string;
}

export interface ProfileRepository {
  getPublishedProfile(handle: string): Promise<CreatorProfile | null>;
  listPublishedHandles(limit: number): Promise<PublishedHandle[]>;
  getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile>;
  /** Strict (never degraded) lookup of the profile the owner can edit with this id; `handles` are hints where the row may live. */
  findStoredProfile(profileId: string, owner: string, handles: readonly string[]): Promise<StoredProfileState>;
  saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile>;
  isUsernameAvailable(handle: string, owner: string, profileId: string): Promise<boolean>;
}

export interface SubscriberRepository {
  captureSubscriber(handle: string, address: string): Promise<void>;
  readSubscribers(handle: string, owner: string): Promise<Subscriber[]>;
}

export interface WaitlistRepository {
  captureWaitlist(input: WaitlistInput): Promise<void>;
}

export interface AssetRepository {
  storeImage(bytes: Uint8Array, owner: string): Promise<string>;
  readImage(id: string, requesterOwner?: string): Promise<StoredImage>;
}

export interface Repositories {
  profiles: ProfileRepository;
  subscribers: SubscriberRepository;
  assets: AssetRepository;
  waitlist: WaitlistRepository;
}
