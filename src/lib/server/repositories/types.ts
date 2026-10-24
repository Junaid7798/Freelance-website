import type { CreatorProfile } from '../../types';
import type { WaitlistInput } from '../../waitlist';

export interface EditorProfile {
  profile: CreatorProfile | null;
  revision: number;
  published: boolean;
  isPublishedVersion: boolean;
  canEdit: boolean;
}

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
