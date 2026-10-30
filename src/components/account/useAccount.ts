'use client';

import { useCallback, useEffect, useState } from 'react';
import { isRecord } from '@/lib/handles';
import { safeAuthReturn } from '@/lib/auth/redirects';
import { ACCOUNT_RESET_CALLBACK_EXPIRED, ACCOUNT_CHECK_EMAIL, ACCOUNT_LINK_INVALID, ACCOUNT_RESEND_SENT } from '@/lib/auth/copy';
import { passwordPolicyError } from '@/lib/auth/password';
import { AuthRequestError, authRequestError } from '@/lib/auth/clientErrors';
import type { AccountUser, ClaimPreview } from '@/lib/auth/types';

interface AccountState { loading: boolean; enabled: boolean; signupEnabled: boolean; googleEnabled: boolean; user: AccountUser | null; error: string }
interface AccountResponse { body: Record<string, unknown>; status: number }
interface AccountLoad { loaded: boolean; user: AccountUser | null }
export type SignOutScope = 'local' | 'global';
export type PendingEmailAction = 'confirmation' | 'recovery' | '';
/** Why the sign-in screen offers a way to request a new confirmation link. */
export type AccountHelp = 'credentials' | 'link' | '';

async function accountRequest(path: string, method = 'GET', body?: object): Promise<AccountResponse> {
  const response = await fetch(path, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data: unknown = await response.json();
  if (!isRecord(data)) throw new Error('Could not read the account response. Please retry.');
  if (!response.ok) throw authRequestError(response, data, 'The account action could not be completed.');
  return { body: data, status: response.status };
}

function readUser(value: unknown): AccountUser | null {
  if (value === null) return null;
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.email !== 'string'
    || typeof value.confirmed !== 'boolean' || typeof value.accessAllowed !== 'boolean'
    || typeof value.needsReverification !== 'boolean') throw new Error('Could not verify your account.');
  return { id: value.id, email: value.email, confirmed: value.confirmed, accessAllowed: value.accessAllowed, needsReverification: value.needsReverification };
}

export function useAccount(returnTo = '/account'): {
  state: AccountState; busy: boolean; notice: string; preview: ClaimPreview | null; pendingEmail: string; pendingEmailAction: PendingEmailAction; help: AccountHelp; sentAt: number; sentCount: number;
  signIn: (email: string, password: string) => Promise<void>; signUp: (email: string, password: string) => Promise<void>;
  resendConfirmation: (email?: string) => Promise<boolean>; requestPasswordReset: (email: string, secureAccount?: boolean) => Promise<boolean>;
  changePassword: (currentPassword: string, password: string, confirm: string) => Promise<boolean>;
  signOut: (scope?: SignOutScope) => Promise<void>; claim: () => Promise<void>; retry: () => Promise<void>; clearPendingEmail: () => void; clearNotice: () => void; clearError: () => void;
} {
  const safeReturn = safeAuthReturn(returnTo);
  const [state, setState] = useState<AccountState>({ loading: true, enabled: false, signupEnabled: false, googleEnabled: false, user: null, error: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingEmailAction, setPendingEmailAction] = useState<PendingEmailAction>('');
  const [preview, setPreview] = useState<ClaimPreview | null>(null);
  const [help, setHelp] = useState<AccountHelp>('');
  const [sent, setSent] = useState({ at: 0, count: 0 });
  const clearPendingEmail = useCallback(() => { setPendingEmail(''); setPendingEmailAction(''); }, []);
  const clearNotice = useCallback(() => setNotice(''), []);
  const clearError = useCallback(() => { setState(previous => ({ ...previous, error: '' })); setHelp(''); }, []);
  const load = useCallback(async (): Promise<AccountLoad> => {
    try {
      const { body } = await accountRequest('/api/account');
      const user = readUser(body.user);
      const authError = new URL(window.location.href).searchParams.get('authError');
      const callbackFailed = !user && authError !== null;
      const linkProblem = !user && (authError === 'link-invalid' || authError === 'expired');
      const callbackMessage = linkProblem ? ACCOUNT_LINK_INVALID
        : authError === 'reset-expired'
        ? ACCOUNT_RESET_CALLBACK_EXPIRED
        : authError === 'google-unavailable' ? 'Google sign-in is temporarily unavailable. You can still use email and password.'
          : authError === 'google-cancelled' ? 'Google sign-in was cancelled. You can still use email and password.'
            : authError === 'secure-account' ? 'This account needs secure email verification before Google sign-in. Use the email recovery flow to continue.'
              : authError === 'google-email-unverified' ? 'Confirm the email address on your Google account, or continue with email and password.'
                : authError === 'session-revoke-failed' ? 'We could not safely end the incomplete session. Retry, or contact support if this continues.'
                  : callbackFailed ? 'Account sign-in could not be completed. Please try again.' : '';
      if (linkProblem) setHelp('link');
      setState({ loading: false, enabled: body.enabled === true, signupEnabled: body.signupEnabled === true, googleEnabled: body.googleEnabled === true, user, error: callbackMessage });
      if (!user?.confirmed || !user.accessAllowed) { setPreview(null); return { loaded: true, user }; }
      const { body: claim } = await accountRequest('/api/account/claim');
      if (!Array.isArray(claim.profiles) || !claim.profiles.every(item => isRecord(item) && typeof item.handle === 'string' && typeof item.displayName === 'string')) throw new Error('Could not load the browser transfer summary.');
      setPreview({ profiles: claim.profiles.map(item => ({ handle: String(item.handle), displayName: String(item.displayName) })), assetCount: Number(claim.assetCount) || 0, alreadyClaimed: claim.alreadyClaimed === true });
      return { loaded: true, user };
    } catch (reason) {
      setState(previous => ({ ...previous, loading: false, error: reason instanceof Error ? reason.message : 'Account access is unavailable. Please retry.' }));
      return { loaded: false, user: null };
    }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function perform(action: () => Promise<void>, onError?: (reason: unknown) => void): Promise<boolean> {
    if (busy) return false;
    setBusy(true); setNotice(''); setHelp(''); setState(previous => ({ ...previous, error: '' }));
    try { await action(); return true; }
    catch (reason) {
      setState(previous => ({ ...previous, error: reason instanceof Error ? reason.message : 'Please retry this action.' }));
      onError?.(reason);
      return false;
    }
    finally { setBusy(false); }
  }
  const markSent = (): void => setSent(previous => ({ at: Date.now(), count: previous.count + 1 }));
  async function retry(): Promise<void> {
    setState(previous => ({ ...previous, loading: true, error: '' }));
    await load();
  }
  return { state, busy, notice, preview, pendingEmail, pendingEmailAction, help, sentAt: sent.at, sentCount: sent.count,
    signIn: async (email, password) => { await perform(async () => {
      await accountRequest('/api/auth/sign-in', 'POST', { email, password, next: safeReturn });
      const result = await load();
      if (!result.loaded) return;
      if (!result.user) {
        setPendingEmail(email.trim()); setPendingEmailAction('confirmation');
        setNotice('Check your email for the next step, or use password recovery.');
        return;
      }
      if (result.user.needsReverification && result.user.accessAllowed) {
        setNotice('Confirm your email and choose a new password to secure this account.');
        return;
      }
      if (!result.user.confirmed) {
        setPendingEmail(email.trim()); setPendingEmailAction('confirmation');
        setNotice('Confirm your email before opening your pages.');
        return;
      }
      if (!result.user.accessAllowed) throw new Error('This account cannot access pages right now. Please use password recovery or contact support.');
      window.location.assign(safeReturn);
    }, reason => { if (reason instanceof AuthRequestError && reason.status === 401) setHelp('credentials'); }); },
    signUp: async (email, password) => { await perform(async () => {
      const policyProblem = passwordPolicyError(password, email);
      if (policyProblem) throw new Error(policyProblem);
      const result = await accountRequest('/api/auth/sign-up', 'POST', { email, password, next: safeReturn });
      if (result.status !== 202) throw new Error('We could not send the confirmation email. Please retry.');
      markSent();
      setPendingEmail(email.trim()); setPendingEmailAction('confirmation'); setNotice(typeof result.body.message === 'string' ? result.body.message : ACCOUNT_CHECK_EMAIL);
    }); },
    resendConfirmation: (email = pendingEmail) => perform(async () => {
      const result = await accountRequest('/api/auth/resend', 'POST', { email: email.trim(), next: safeReturn });
      if (result.status !== 202) throw new Error('We could not resend the confirmation email. Please retry.');
      markSent();
      setPendingEmail(email.trim()); setPendingEmailAction('confirmation'); setNotice(ACCOUNT_RESEND_SENT);
    }),
    requestPasswordReset: (email, secureAccount = false) => perform(async () => {
      const { body } = await accountRequest('/api/auth/reset', 'POST', { email, next: safeReturn, ...(secureAccount ? { secureAccount: true } : {}) });
      markSent();
      setPendingEmail(email.trim()); setPendingEmailAction('recovery');
      setNotice(typeof body.message === 'string' ? body.message : 'If that email has an account, a reset link is on its way.');
    }),
    changePassword: async (currentPassword, password, confirm) => {
      if (busy) return false;
      setBusy(true); setNotice(''); setState(previous => ({ ...previous, error: '' }));
      try {
        const policyProblem = passwordPolicyError(password, state.user?.email ?? '');
        if (policyProblem) throw new Error(policyProblem);
        await accountRequest('/api/auth/password/change', 'POST', { currentPassword, password, confirm });
        setNotice('Your password has been changed. Other devices have been signed out.');
        return true;
      } catch (reason) {
        setState(previous => ({ ...previous, error: reason instanceof Error ? reason.message : 'Please retry this action.' }));
        return false;
      } finally { setBusy(false); }
    },
    signOut: async (scope = 'local') => { await perform(async () => { await accountRequest('/api/auth/sign-out', 'POST', { scope }); setPreview(null); setPendingEmail(''); setPendingEmailAction(''); await load(); setNotice(scope === 'global' ? 'You are signed out on all devices.' : 'You are signed out on this device.'); }); },
    claim: async () => { await perform(async () => { await accountRequest('/api/account/claim', 'POST'); await load(); setNotice('Your browser pages are now connected to this account.'); }); },
    retry,
    clearPendingEmail,
    clearNotice,
    clearError,
  };
}
