import type { CreatorProfile } from '../types';
import type { RecoveryScope } from '../browserRecoveryScope';

export type SaveStatus = 'Unsaved changes' | 'Saving draft…' | 'Draft saved' | 'Publishing…' | 'Published' | 'Could not save' | 'Sign in to begin';
export type SaveAttempt = 'draft' | 'publish';

export interface EditorState {
  profile: CreatorProfile | null;
  revision: number;
  published: boolean;
  canEdit: boolean;
  layoutCommerceWritesEnabled: boolean;
  builderLayout: boolean;
  /** The stored page layout was unreadable and is shown without it; the next save replaces it. */
  layoutDegraded: boolean;
  status: SaveStatus;
  error: string;
  notice: string;
  recovery: CreatorProfile | null;
  liveHandle: string;
  recoveryScope: RecoveryScope | null;
  savedUsername: string;
  saveConflict: boolean;
  reloadRequired: boolean;
  lastSaveAttempt: SaveAttempt | null;
}

export const INITIAL_EDITOR: EditorState = { profile: null, revision: 0, published: false, canEdit: true, layoutCommerceWritesEnabled: false, builderLayout: false, layoutDegraded: false,
  status: 'Unsaved changes', error: '', notice: '', recovery: null, liveHandle: '', recoveryScope: null,
  savedUsername: '', saveConflict: false, reloadRequired: false, lastSaveAttempt: null };

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
