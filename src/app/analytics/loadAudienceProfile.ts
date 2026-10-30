import { getActiveUsername } from '@/lib/profileDraftStorage';
import { loadEditorProfile, type EditorProfileResult } from '@/lib/profileApi';
import { assertRecoveryScope } from '@/lib/studio/accountScope';

export async function loadAudienceProfile(requestedHandle?: string): Promise<EditorProfileResult> {
  const latest = await loadEditorProfile();
  const scope = latest.recoveryScope ?? 'legacy';
  const handle = requestedHandle ?? getActiveUsername(scope);
  if (!handle || handle === latest.profile?.username) return latest;
  const selected = await loadEditorProfile(handle);
  assertRecoveryScope(scope, selected.recoveryScope);
  if (requestedHandle || selected.profile && selected.canEdit) return selected;
  return latest;
}
