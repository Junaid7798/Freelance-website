import type { CreatorProfile } from '../types';
import type { SaveResult } from '../profileDraftStorage';
import { markStarterDraft } from '../studio/starterHandoff';

export type DraftResult = { success: true; href: string } | { success: false; error: string };

export function createExampleDraft(profile: CreatorProfile): CreatorProfile {
  const draft = structuredClone(profile);
  const identity = crypto.randomUUID();
  draft.id = identity;
  draft.username = `my-page-${identity.slice(0, 8)}`;
  draft.isVerified = false;
  draft.planStatus = 'free';
  draft.trialEndsAt = '';
  delete draft.customDomain;
  delete draft.pixelConfig;
  delete draft.importedFrom;
  delete draft.seoConfig;
  draft.themeConfig.showVerifiedBadge = false;
  draft.blocks = draft.blocks.map((block) => ({ ...block, id: crypto.randomUUID(), scheduleStart: undefined, scheduleEnd: undefined }));
  return draft;
}

export function commitExampleDraft(profile: CreatorProfile, save: (draft: CreatorProfile) => SaveResult): DraftResult {
  try {
    const draft = createExampleDraft(profile);
    const result = save(draft);
    if (!result.success) return { success: false, error: result.error || 'Could not save your example. Please try again.' };
    markStarterDraft(draft);
    return { success: true, href: `/studio?handle=${encodeURIComponent(draft.username)}` };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Could not create your draft. Please try again.' };
  }
}
