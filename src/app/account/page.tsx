'use client';

import { useCallback, useState, useSyncExternalStore, type FormEvent, type ReactElement } from 'react';
import Link from 'next/link';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { FloughtLoading } from '@/components/FloughtLoading';
import { AccountAccess, type AccountMode } from '@/components/account/AccountAccess';
import { AccountProductCanvas } from '@/components/account/AccountProductCanvas';
import { AccountSettings } from '@/components/account/AccountSettings';
import { BillingPanel } from '@/components/account/BillingPanel';
import { useAccount } from '@/components/account/useAccount';
import { safeAuthReturn } from '@/lib/auth/redirects';
import '@/components/account/account.css';

function subscribeToAccountRoute(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

function requestedMode(): AccountMode {
  return new URL(window.location.href).searchParams.get('mode') === 'sign-up' ? 'sign-up' : 'sign-in';
}

export default function AccountPage(): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // /signup and /sign-up redirect here with ?mode=sign-up; any later choice by the person wins.
  const initialMode = useSyncExternalStore(subscribeToAccountRoute, requestedMode, (): AccountMode => 'sign-in');
  const [chosenMode, setMode] = useState<AccountMode | null>(null);
  const mode = chosenMode ?? initialMode;
  const returnTo = useSyncExternalStore(subscribeToAccountRoute, () => safeAuthReturn(new URL(window.location.href).searchParams.get('next')), () => '/account');
  const { state, busy, notice, preview, pendingEmail, pendingEmailAction, help, sentAt, signIn, signUp, resendConfirmation, requestPasswordReset, changePassword, signOut, claim, retry, clearPendingEmail, clearNotice, clearError } = useAccount(returnTo);

  const switchMode = useCallback((next: AccountMode): void => {
    setMode(next); setPassword(''); clearError();
    if (next !== 'check-email') { clearPendingEmail(); clearNotice(); }
  }, [clearPendingEmail, clearNotice, clearError]);
  function submitSignIn(event: FormEvent<HTMLFormElement>): void { event.preventDefault(); void signIn(email, password); }
  function submitSignUp(event: FormEvent<HTMLFormElement>): void { event.preventDefault(); setPassword(''); void signUp(email, password); }
  function submitReset(event: FormEvent<HTMLFormElement>): void { event.preventDefault(); void requestPasswordReset(email, mode === 'legacy-upgrade'); }
  const accountUser = state.user;
  const showSettings = Boolean(accountUser && mode !== 'legacy-upgrade');

  return <div className="account-page">
    <a className="account-skip-link" href="#main-content">Skip to content</a>
    <header className="account-topbar">
      <Link href="/" aria-label="Flought home"><BrandIdentity size="nav" /></Link>
      <Link className="account-home-link" href="/">Back to home <span aria-hidden>↗</span></Link>
    </header>
    <main id="main-content" tabIndex={-1} className="account-main">
      <div className="account-left-column">
        {state.loading ? <FloughtLoading label="Opening your account…" compact /> : showSettings && accountUser
          ? <AccountSettings user={accountUser} busy={busy} error={state.error} notice={notice} sentAt={sentAt}
            onResend={() => void resendConfirmation(accountUser.email)} onRecover={() => void requestPasswordReset(accountUser.email)}
            onSignOut={scope => void signOut(scope)} onSecure={() => { setEmail(accountUser.email); switchMode('legacy-upgrade'); }}
            onChangePassword={changePassword} />
          : state.enabled ? <AccountAccess mode={mode} email={email} password={password} pendingEmail={pendingEmail} pendingEmailAction={pendingEmailAction} error={state.error} notice={notice} busy={busy}
            googleEnabled={state.googleEnabled} signupEnabled={state.signupEnabled} next={returnTo} onEmail={setEmail} onPassword={setPassword} onMode={switchMode}
            onSignIn={submitSignIn} onSignUp={submitSignUp} onReset={submitReset}
            help={help} sentAt={sentAt} onResendEmail={resendConfirmation}
            onResend={() => pendingEmailAction === 'recovery' ? requestPasswordReset(pendingEmail) : resendConfirmation(pendingEmail)} />
            : state.error ? <section className="account-access"><p className="account-kicker">FLOUGHT ACCOUNT</p><h1>We couldn’t open your account</h1><p role="alert" className="account-error">{state.error}</p><button className="account-primary" type="button" disabled={busy} onClick={() => void retry()}>Retry</button></section>
              : <section className="account-access"><p className="account-kicker">FLOUGHT ACCOUNT</p><h1>Welcome back</h1><p>Account sign-in is not available in this environment yet. Your browser work is still here.</p></section>}
        {!state.loading && state.user?.accessAllowed && <BillingPanel />}
        {!state.loading && state.user?.confirmed && preview && !preview.alreadyClaimed && preview.profiles.length > 0 && <section className="account-transfer">
          <h2>Connect your browser pages</h2><p>Bring these pages and their subscribers into your account.</p>
          <ul>{preview.profiles.map(profile => <li key={profile.handle}>{profile.displayName} <span>@{profile.handle}</span></li>)}</ul>
          <button className="account-primary" type="button" disabled={busy} onClick={() => void claim()}>{busy ? 'Connecting…' : 'Connect these pages'}</button>
        </section>}
      </div>
      <AccountProductCanvas />
    </main>
  </div>;
}
