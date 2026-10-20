'use client';

import { useCallback, useEffect, useState } from 'react';
import { isRecord } from '@/lib/handles';
import { ACCOUNT_RESET_CALLBACK_EXPIRED } from '@/lib/auth/copy';
import type { AccountUser, ClaimPreview } from '@/lib/auth/types';

interface AccountState { loading: boolean; enabled: boolean; user: AccountUser | null; error: string }

async function accountRequest(path: string, method = 'GET', body?: object): Promise<Record<string, unknown>> {
  const response = await fetch(path, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data: unknown = await response.json();
  if (!isRecord(data)) throw new Error('Could not read the account response. Please retry.');
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'The account action could not be completed.');
  return data;
}

function readUser(value: unknown): AccountUser | null {
  if (value === null) return null;
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.email !== 'string' || typeof value.confirmed !== 'boolean') throw new Error('Could not verify your account.');
  return { id: value.id, email: value.email, confirmed: value.confirmed };
}

export function useAccount(): {
  state: AccountState; busy: boolean; notice: string; preview: ClaimPreview | null;
  signIn: (email: string, password: string) => Promise<void>; signUp: (email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>; signOut: () => Promise<void>; claim: () => Promise<void>; clearError: () => void;
} {
  const [state, setState] = useState<AccountState>({ loading: true, enabled: false, user: null, error: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState<ClaimPreview | null>(null);
  const load = useCallback(async (): Promise<void> => {
    try {
      const data = await accountRequest('/api/account');
      const user = readUser(data.user);
      const authError = new URL(window.location.href).searchParams.get('authError');
      const callbackFailed = !user && authError !== null;
      const callbackMessage = authError === 'reset-expired'
        ? ACCOUNT_RESET_CALLBACK_EXPIRED
        : callbackFailed ? 'That sign-in link expired. Sign in with your email and password.' : '';
      setState({ loading: false, enabled: data.enabled === true, user, error: callbackMessage });
      if (!user?.confirmed) { setPreview(null); return; }
      const result = await accountRequest('/api/account/claim');
      if (!Array.isArray(result.profiles) || !result.profiles.every(item => isRecord(item) && typeof item.handle === 'string' && typeof item.displayName === 'string')) throw new Error('Could not load the browser transfer summary.');
      setPreview({ profiles: result.profiles.map(item => ({ handle: String(item.handle), displayName: String(item.displayName) })), assetCount: Number(result.assetCount) || 0, alreadyClaimed: result.alreadyClaimed === true });
    } catch (reason) { setState(previous => ({ ...previous, loading: false, error: reason instanceof Error ? reason.message : 'Account access is unavailable. Please retry.' })); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function perform(action: () => Promise<void>): Promise<void> {
    if (busy) return;
    setBusy(true); setNotice(''); setState(previous => ({ ...previous, error: '' }));
    try { await action(); }
    catch (reason) { setState(previous => ({ ...previous, error: reason instanceof Error ? reason.message : 'Please retry this action.' })); }
    finally { setBusy(false); }
  }
  return { state, busy, notice, preview,
    signIn: (email, password) => perform(async () => { await accountRequest('/api/auth/sign-in', 'POST', { email, password }); await load(); setNotice('You are signed in. Your pages stay with this email.'); }),
    signUp: (email, password) => perform(async () => { await accountRequest('/api/auth/sign-up', 'POST', { email, password }); await load(); setNotice('Your account is ready. Open Studio to create your page.'); }),
    requestPasswordReset: (email) => perform(async () => {
      const data = await accountRequest('/api/auth/reset', 'POST', { email });
      setNotice(typeof data.message === 'string' ? data.message : 'If that email has an account, a reset link is on its way.');
    }),
    signOut: () => perform(async () => { await accountRequest('/api/auth/sign-out', 'POST'); setPreview(null); await load(); setNotice('You are signed out. Your saved work remains in your account.'); }),
    claim: () => perform(async () => { await accountRequest('/api/account/claim', 'POST'); await load(); setNotice('Your browser pages are now connected to this account.'); }),
    clearError: () => setState(previous => ({ ...previous, error: '' })),
  };
}
