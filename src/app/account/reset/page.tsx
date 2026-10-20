'use client';

import { useState, type ReactElement } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloughtLoading } from '@/components/FloughtLoading';
import { usePasswordReset } from '@/components/account/usePasswordReset';
import { ACCOUNT_RESET_EXPIRED, ACCOUNT_RESET_NEW_PASSWORD_HINT } from '@/lib/auth/copy';
import '@/components/account/account.css';

export default function AccountResetPage(): ReactElement {
  const { state, busy, notice, confirm, clearError } = usePasswordReset();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return <div className="account-page">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="account-main">
      <h1>Choose a new password.</h1>
      <p className="account-intro">Use the link from your email to set a fresh password for your account.</p>
      {state.loading ? <FloughtLoading label="Checking your reset link…" compact /> : state.ready ? <section className="account-panel" aria-labelledby="reset-heading">
        <h2 id="reset-heading">New password</h2>
        <p>Signed in as {state.email}</p>
        <form onSubmit={event => { event.preventDefault(); void confirm(password, confirmPassword); }}>
          <label htmlFor="reset-password">New password</label>
          <input id="reset-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={event => { setPassword(event.target.value); clearError(); }} />
          <label htmlFor="reset-confirm">Confirm new password</label>
          <input id="reset-confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); clearError(); }} />
          <button className="account-primary" disabled={busy || password.length < 8 || confirmPassword.length < 8}>{busy ? 'Saving password…' : 'Save new password'}</button>
          <p className="account-hint">{ACCOUNT_RESET_NEW_PASSWORD_HINT}</p>
        </form>
      </section> : <section className="account-panel" aria-labelledby="reset-expired-heading">
        <h2 id="reset-expired-heading">Reset link needed</h2>
        <p role="alert">{state.error || ACCOUNT_RESET_EXPIRED}</p>
        <Link className="account-forgot-link" href="/account">Request a new link from your account</Link>
      </section>}
      {!state.loading && state.error && state.ready && <p role="alert" className="account-error account-page-error">{state.error}</p>}
      {notice && <p role="status" aria-live="polite" className="account-notice">{notice}</p>}
      <Link className="account-studio" href="/account">Back to account</Link>
    </main>
    <Footer />
  </div>;
}
