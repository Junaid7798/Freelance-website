import type { CreatorProfile } from '../types';
import type { RecoveryScope } from '../browserRecoveryScope';
import { clearGuestDraft, readGuestDraft } from './guestDraft';

/** What the saved guest page became. `gone` means another tab already adopted it, so the caller should ask the server again. */
export type AdoptOutcome =
  | { kind: 'skipped' }
  | { kind: 'gone' }
  | { kind: 'adopted'; saved: CreatorProfile; publishIntent: boolean }
  | { kind: 'failed'; profile: CreatorProfile; error: unknown };

interface AdoptInput {
  scope: RecoveryScope;
  handle: string;
  /** The address carried adopt=1, which only the guest Publish dialog adds. */
  adopt: boolean;
  /** The server already holds a page for this handle. */
  serverHasPage: boolean;
  /** Ids of pages this browser already knows in the account, so a leftover record is never saved twice. */
  knownProfileIds: readonly string[];
  /** Saves the page as a draft. It must never publish. */
  saveDraft: (profile: CreatorProfile) => Promise<CreatorProfile>;
  /** Removes the guest-scoped working copies once the account holds the page. */
  clearGuestScope: (profile: CreatorProfile) => void;
}

async function inLock<T>(run: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  return locks ? locks.request('flought-guest-adopt', run) : run();
}

/**
 * Moves the guest's page into the account that just signed in, once. The record is cleared only after the draft save
 * succeeded, and the lock plus the re-read inside it stop two tabs (or a double load) from saving it twice.
 */
export async function adoptGuestDraft(input: AdoptInput): Promise<AdoptOutcome> {
  if (!input.adopt || !input.scope.startsWith('account:') || input.serverHasPage) return { kind: 'skipped' };
  return inLock(async (): Promise<AdoptOutcome> => {
    const record = readGuestDraft();
    if (!record) return { kind: 'gone' };
    const profile = record.profile;
    if (profile.username !== input.handle) return { kind: 'skipped' };
    if (input.knownProfileIds.includes(profile.id)) {
      clearGuestDraft();
      input.clearGuestScope(profile);
      return { kind: 'skipped' };
    }
    try {
      const saved = await input.saveDraft(profile);
      clearGuestDraft();
      input.clearGuestScope(profile);
      return { kind: 'adopted', saved, publishIntent: record.publishIntent };
    } catch (error) { return { kind: 'failed', profile, error }; }
  });
}
