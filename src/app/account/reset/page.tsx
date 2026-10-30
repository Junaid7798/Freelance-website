'use client';

import { useState, type ReactElement } from 'react';
import Link from 'next/link';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { AccountProductCanvas } from '@/components/account/AccountProductCanvas';
import { usePasswordReset } from '@/components/account/usePasswordReset';
import { ACCOUNT_RESET_EXPIRED, ACCOUNT_RESET_NEW_PASSWORD_HINT } from '@/lib/auth/copy';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth/password';
import '@/components/account/account.css';

export default function AccountResetPage(): ReactElement {
  const { state, busy, notice, confirm, clearError } = usePasswordReset();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return <div className="account-page">
    <a className="account-skip-link" href="#main-content">Skip to content</a>
    <header className="account-topbar"><Link href="/" aria-label="Flought home"><BrandIdentity size="nav" /></Link><Link className="account-home-link" href="/account">Back to account</Link></header>
    <main id="main-content" tabIndex={-1} className="account-main">
      <div className="account-left-column">
        {state.loading ? <p role="status" className="account-lede">Checking your reset link…</p> : state.ready ? <section className="account-access" aria-labelledby="reset-heading">
          <p className="account-kicker">FLOUGHT ACCOUNT</p><h1 id="reset-heading">Choose a new password</h1>
          <p className="account-lede">For {state.email}. Your existing drafts stay with your account.</p>
          {state.error && <p role="alert" className="account-error">{state.error}</p>}
          <form onSubmit={event => { event.preventDefault(); void confirm(password, confirmPassword); }}>
            <label htmlFor="reset-password">New password</label>
            <div className="account-password-field"><input id="reset-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={password} onChange={event => { setPassword(event.target.value); clearError(); }} /><button type="button" className="account-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
            <label htmlFor="reset-confirm">Confirm new password</label>
            <div className="account-password-field"><input id="reset-confirm" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); clearError(); }} /><button type="button" className="account-password-toggle" aria-label={showConfirm ? 'Hide confirmation' : 'Show confirmation'} aria-pressed={showConfirm} onClick={() => setShowConfirm(value => !value)}>{showConfirm ? 'Hide' : 'Show'}</button></div>
            <button type="submit" className="account-primary" disabled={busy || password.length < PASSWORD_MIN_LENGTH || confirmPassword.length < PASSWORD_MIN_LENGTH}>{busy ? 'Saving password…' : 'Save new password'}</button>
            <p className="account-hint">{ACCOUNT_RESET_NEW_PASSWORD_HINT}</p>
          </form>
          {notice && <p role="status" aria-live="polite" className="account-notice">{notice}</p>}
        </section> : <section className="account-access" aria-labelledby="reset-expired-heading">
          <p className="account-kicker">FLOUGHT ACCOUNT</p><h1 id="reset-expired-heading">Reset link needed</h1>
          <p role="alert" className="account-error">{state.error || ACCOUNT_RESET_EXPIRED}</p>
          <Link className="account-primary" href="/account">Request a new link</Link>
        </section>}
      </div>
      <AccountProductCanvas />
    </main>
  </div>;
}
