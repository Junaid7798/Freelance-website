'use client';

import { useState } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { saveProfile } from '@/lib/storage';
import { isCreatorProfile } from '@/lib/validation/profile';
import { normalizeLinktreeHandle } from '@/lib/linktreeInput';
import { resolveRecoveryScope } from '@/lib/studio/accountScope';
import { markStarterDraft } from '@/lib/studio/starterHandoff';
import { createSampleProfile } from './sampleProfiles';

const IMPORT_TIMEOUT_MS = 10_000;

interface ImportState {
  loading: boolean;
  error: string;
  claimedProfile: CreatorProfile | null;
  sample: boolean;
  importProfile: (input: string) => Promise<void>;
  trySample: (key: string) => void;
}

function responseError(value: unknown): string {
  if (value && typeof value === 'object' && 'error' in value && typeof value.error === 'string') return value.error;
  return 'The profile could not be imported. Please try again.';
}

export function useLinktreeImport(onImported?: (profile: CreatorProfile) => void): ImportState {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [claimedProfile, setClaimedProfile] = useState<CreatorProfile | null>(null);
  const [sample, setSample] = useState<boolean>(false);

  const persist = async (profile: CreatorProfile, isSample: boolean): Promise<void> => {
    // Signed-out visitors have no account scope to save under; the browser handoff record
    // carries the starter draft through sign-in instead. Guests also keep it as their working copy.
    const scope = await resolveRecoveryScope().catch((): null => null);
    if (scope) {
      const result = saveProfile(profile, scope);
      if (!result.success) throw new Error(result.error || 'This browser could not save your draft. Please try again.');
    }
    if (!scope || scope === 'guest') markStarterDraft(profile);
    setSample(isSample);
    setClaimedProfile(profile);
    onImported?.(profile);
  };

  const importProfile = async (input: string): Promise<void> => {
    if (loading) return;
    setError('');
    setClaimedProfile(null);
    const handle = normalizeLinktreeHandle(input);
    if (!handle) {
      setError('Enter a valid linktr.ee profile URL or handle.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle }), signal: AbortSignal.timeout(IMPORT_TIMEOUT_MS),
      });
      const data: unknown = await response.json().catch((): never => {
        throw new Error('The import service returned an invalid response. Please try again.');
      });
      if (!response.ok || !data || typeof data !== 'object' || !('success' in data)
        || data.success !== true || !('profile' in data) || !isCreatorProfile(data.profile)) {
        throw new Error(responseError(data));
      }
      await persist(data.profile, false);
    } catch (failure: unknown) {
      setError(failure instanceof Error && failure.name === 'TimeoutError'
        ? 'Import took too long. Please try again.'
        : failure instanceof Error ? failure.message : 'Import failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const trySample = (key: string): void => {
    if (loading) return;
    setError('');
    setClaimedProfile(null);
    void (async (): Promise<void> => {
      try {
        const profile = createSampleProfile(key);
        if (!profile) throw new Error('This sample is unavailable. Please choose another.');
        await persist(profile, true);
      } catch (failure: unknown) {
        setError(failure instanceof Error ? failure.message : 'The sample could not be saved.');
      }
    })();
  };
  return { loading, error, claimedProfile, sample, importProfile, trySample };
}
