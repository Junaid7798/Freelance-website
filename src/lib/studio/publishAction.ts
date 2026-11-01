import type { SaveStatus } from './editorState';

export type PublishActionState = 'publish' | 'update' | 'current' | 'working';

export interface PublishActionModel {
  /** What the primary toolbar button says. */
  label: string;
  state: PublishActionState;
  /** True when pressing it would change nothing: the page is live and matches the latest draft. */
  inSync: boolean;
}

/**
 * The primary toolbar action as the page's live state asks for it: "Publish" before the first publish,
 * "Update" when the live page differs from the draft, and a quiet "Published" once they match.
 * Presentation only; saving and publishing themselves are unchanged.
 */
export function studioPublishAction(input: { status: SaveStatus; published: boolean; dirty: boolean }): PublishActionModel {
  if (input.status === 'Publishing…') return { label: 'Publishing…', state: 'working', inSync: false };
  if (!input.published) return { label: 'Publish', state: 'publish', inSync: false };
  // Live and the saved draft is the published version: nothing to push.
  if (input.status === 'Published' && !input.dirty) return { label: 'Published', state: 'current', inSync: true };
  return { label: 'Update', state: 'update', inSync: false };
}
