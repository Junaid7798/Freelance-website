'use client';

import { useState, type ReactElement } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloughtLoading } from '@/components/FloughtLoading';
import { useAccount } from '@/components/account/useAccount';
import { BillingPanel } from '@/components/account/BillingPanel';
import {
  ACCOUNT_CREATE_STEPS, ACCOUNT_FORGOT_PROMPT, ACCOUNT_INSTANT_SIGNUP, ACCOUNT_PASSWORD_HINT, ACCOUNT_RESET_EMAIL_HINT,
} from '@/lib/auth/copy';
import '@/components/account/account.css';

type AuthMode = 'sign-in' | 'sign-up' | 'forgot-password';

export default function AccountPage(): ReactElement {
  const { state, busy, notice, preview, signIn, signUp, requestPasswordReset, signOut, claim, clearError } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<AuthMode>('sign-in');

  function switchMode(next: AuthMode): void {
    setMode(next);
    clearError();
    if (next !== 'sign-in') setPassword('');
  }

  return <div className="account-page">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="account-main">
      <header className="account-introduction">
        <h1>Your pages,<br />wherever you are.</h1>
        <p className="account-intro">Save privately, make it yours, and publish when you are ready. Your account keeps your pages together across devices.</p>
        {!state.user && <div className="account-template-strip" aria-label="Illustrative Flought templates">
          {['canvas', 'journal', 'sound'].map(id => <Image key={id} src={`/templates/${id}.webp`} alt={`${id} example template`} width={156} height={260} loading="lazy" unoptimized />)}
        </div>}
      </header>
      <div className="account-workspace">
      {state.loading ? <FloughtLoading label="Opening your account…" compact /> : <section className="account-panel" aria-labelledby="account-heading">
        <h2 id="account-heading">{state.user ? 'Your account' : mode === 'sign-up' ? 'Create account' : mode === 'forgot-password' ? 'Reset password' : 'Sign in'}</h2>
        {state.user ? <>
          <p>{state.user.email}</p>
          <p className="account-hint">A gift code is entered in Studio, under Settings. It does not remove the Flought name.</p>
          <button type="button" disabled={busy} onClick={() => void signOut()}>Sign out on this device</button>
        </> : state.enabled ? <>
          {mode !== 'forgot-password' && <div className="account-mode-toggle" role="group" aria-label="Account access">
            <button type="button" aria-pressed={mode === 'sign-in'} onClick={() => switchMode('sign-in')}>Sign in</button>
            <button type="button" aria-pressed={mode === 'sign-up'} onClick={() => switchMode('sign-up')}>Create account</button>
          </div>}
          {mode === 'sign-up' && <ol className="account-steps">{ACCOUNT_CREATE_STEPS.map(([title, detail]) => <li key={title}><strong>{title}</strong> {detail}</li>)}</ol>}
          {mode === 'forgot-password' ? <form onSubmit={event => { event.preventDefault(); void requestPasswordReset(email); }}>
            <label htmlFor="account-email">Email address</label>
            <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
            <button className="account-primary" disabled={busy || !email.trim()}>{busy ? 'Sending link…' : 'Email reset link'}</button>
            <p className="account-hint">{ACCOUNT_RESET_EMAIL_HINT}</p>
            <button type="button" className="account-text-button" onClick={() => switchMode('sign-in')}>Back to sign in</button>
          </form> : <form onSubmit={event => { event.preventDefault(); void (mode === 'sign-up' ? signUp(email, password) : signIn(email, password)); }}>
            <label htmlFor="account-email">Email address</label>
            <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
            <label htmlFor="account-password">Password</label>
            <input id="account-password" type="password" autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} />
            {mode === 'sign-in' && <button type="button" className="account-text-button" onClick={() => switchMode('forgot-password')}>{ACCOUNT_FORGOT_PROMPT}</button>}
            <button className="account-primary" disabled={busy || !email.trim() || password.length < 8}>{busy ? (mode === 'sign-up' ? 'Creating account…' : 'Signing in…') : (mode === 'sign-up' ? 'Create account' : 'Sign in')}</button>
            <p className="account-hint">{mode === 'sign-up' ? ACCOUNT_INSTANT_SIGNUP : ACCOUNT_PASSWORD_HINT}</p>
          </form>}
        </> : <p>Accounts are not available in this environment yet. You can keep editing in this browser and return here when sign-in is enabled.</p>}
      </section>}
      {!state.loading && state.error && <p role="alert" className="account-error account-page-error">{state.error}</p>}
      {state.user?.confirmed && <BillingPanel />}
      {state.user?.confirmed && preview && !preview.alreadyClaimed && preview.profiles.length > 0 && <section className="account-panel" aria-labelledby="transfer-heading">
        <h2 id="transfer-heading">Keep these pages with you.</h2>
        <p>This browser owns the pages below. Connect them and their subscribers to this account so you can return from another device.</p>
        <ul>{preview.profiles.map(profile => <li key={profile.handle}>{profile.displayName} <span>@{profile.handle}</span></li>)}</ul>
        <p className="account-hint">Includes {preview.assetCount} uploaded image{preview.assetCount === 1 ? '' : 's'}. Your published pages keep their current appearance.</p>
        <button className="account-primary" type="button" disabled={busy} onClick={() => void claim()}>{busy ? 'Connecting…' : 'Connect these pages'}</button>
      </section>}
      {notice && <p role="status" aria-live="polite" className="account-notice">{notice}</p>}
      <Link className="account-studio" href="/studio">Return to Studio ↗</Link>
      </div>
    </main>
    <Footer />
  </div>;
}
