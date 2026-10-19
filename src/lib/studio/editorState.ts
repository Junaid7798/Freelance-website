import type { CreatorProfile } from '../types';
import type { RecoveryScope } from '../browserRecoveryScope';

export type SaveStatus = 'Unsaved changes' | 'Saving draft…' | 'Draft saved' | 'Publishing…' | 'Published' | 'Could not save' | 'Sign in to begin';

export interface EditorState {
  profile: CreatorProfile | null;
  revision: number;
  published: boolean;
  canEdit: boolean;
  status: SaveStatus;
  error: string;
  notice: string;
  recovery: CreatorProfile | null;
  liveHandle: string;
  recoveryScope: RecoveryScope | null;
}

export const INITIAL_EDITOR: EditorState = { profile: null, revision: 0, published: false, canEdit: true,
  status: 'Unsaved changes', error: '', notice: '', recovery: null, liveHandle: '', recoveryScope: null };

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
