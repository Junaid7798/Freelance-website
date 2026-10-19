import type { CreatorProfile } from '../../types';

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

export interface ProfileRepository {
  getPublishedProfile(handle: string): Promise<CreatorProfile | null>;
  getEditorProfile(handle: string | undefined, owner: string): Promise<EditorProfile>;
  saveEditorProfile(profile: CreatorProfile, owner: string, publish: boolean, revision: number): Promise<EditorProfile>;
}

export interface SubscriberRepository {
  captureSubscriber(handle: string, address: string): Promise<void>;
  readSubscribers(handle: string, owner: string): Promise<Subscriber[]>;
}

export interface AssetRepository {
  storeImage(bytes: Uint8Array, owner: string): Promise<string>;
  readImage(id: string): Promise<StoredImage>;
}

export interface Repositories {
  profiles: ProfileRepository;
  subscribers: SubscriberRepository;
  assets: AssetRepository;
}
