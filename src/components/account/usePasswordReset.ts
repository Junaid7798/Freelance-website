'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isRecord } from '@/lib/handles';
import { passwordPolicyError } from '@/lib/auth/password';
import { authRequestError } from '@/lib/auth/clientErrors';

interface ResetState { loading: boolean; ready: boolean; email: string; error: string }

async function resetRequest(path: string, body: object): Promise<void> {
  const response = await fetch(path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data: unknown = await response.json();
  if (!isRecord(data)) throw new Error('Could not read the reset response. Please retry.');
  if (!response.ok) throw authRequestError(response, data, 'Your password could not be updated.');
}

export function usePasswordReset(): {
  state: ResetState; busy: boolean; notice: string; confirm: (password: string, confirm: string) => Promise<void>; clearError: () => void;
} {
  const router = useRouter();
  const [state, setState] = useState<ResetState>({ loading: true, ready: false, email: '', error: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const load = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch('/api/auth/reset/status', { cache: 'no-store' });
      const data: unknown = await response.json();
      if (!isRecord(data) || data.enabled === false) {
        setState({ loading: false, ready: false, email: '', error: 'Password reset is unavailable in this environment.' });
        return;
      }
      if (data.ready === true && typeof data.email === 'string') {
        setState({ loading: false, ready: true, email: data.email, error: '' });
        return;
      }
      setState({ loading: false, ready: false, email: '', error: '' });
    } catch (reason) {
      setState({ loading: false, ready: false, email: '', error: reason instanceof Error ? reason.message : 'Password reset is unavailable. Please retry.' });
    }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function confirm(password: string, confirmPassword: string): Promise<void> {
    if (busy) return;
    setBusy(true); setNotice(''); setState(previous => ({ ...previous, error: '' }));
    try {
      const policyProblem = password === confirmPassword ? passwordPolicyError(password, state.email) : 'The passwords do not match.';
      if (policyProblem) throw new Error(policyProblem);
      await resetRequest('/api/auth/reset/confirm', { password, confirm: confirmPassword });
      setNotice('Your password is updated. Taking you to your account…');
      router.push('/account');
    } catch (reason) {
      setState(previous => ({ ...previous, error: reason instanceof Error ? reason.message : 'Please retry this action.' }));
    } finally { setBusy(false); }
  }
  return { state, busy, notice, confirm, clearError: () => setState(previous => ({ ...previous, error: '' })) };
}
