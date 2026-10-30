'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import type { AccountUser } from '@/lib/auth/types';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth/password';
import { useResendCooldown } from '@/components/account/useResendCooldown';

interface Props {
  user: AccountUser; busy: boolean; error: string; notice: string; sentAt: number;
  onSignOut: (scope: 'local' | 'global') => void; onSecure: () => void;
  onResend: () => void; onRecover: () => void;
  onChangePassword: (currentPassword: string, password: string, confirm: string) => Promise<boolean>;
}

export function AccountSettings({ user, busy, error, notice, sentAt, onSignOut, onSecure, onResend, onRecover, onChangePassword }: Props): ReactElement {
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const { cooldown, label: resendLabel } = useResendCooldown(sentAt, busy);
  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (password !== confirm) { setMismatch(true); return; }
    setMismatch(false);
    void onChangePassword(currentPassword, password, confirm).then(changed => { if (changed) { setCurrentPassword(''); setPassword(''); setConfirm(''); } });
  }
  return <section className="account-settings" aria-labelledby="account-settings-heading">
    <p className="account-kicker">ACCOUNT</p>
    <h1 id="account-settings-heading">Your account</h1>
    <p className="account-email">{user.email}</p>
    {error && <p role="alert" className="account-error">{error}</p>}
    {notice && <p role="status" aria-live="polite" className="account-notice">{notice}</p>}
    {user.needsReverification && <div className="account-security-note" role="status">
      <h2>Secure your account</h2>
      <p>Confirm your email and choose a new password. Your pages and current subscription stay available.</p>
      <button className="account-primary" type="button" onClick={onSecure}>Secure this account</button>
    </div>}
    {!user.confirmed && !user.needsReverification && <div className="account-security-note">
      <h2>Confirm your email</h2>
      <p>Confirm your email to open your pages. You can resend the message or use password recovery.</p>
      <button className="account-secondary" type="button" disabled={busy || cooldown > 0} onClick={onResend}>{resendLabel('Resend confirmation email')}</button>
      <button className="account-text-button" type="button" disabled={busy} onClick={onRecover}>Recover password</button>
    </div>}
    {user.confirmed && <section className="account-password-settings" aria-labelledby="password-settings-heading">
      <h2 id="password-settings-heading">Change password</h2>
      <form onSubmit={submit}>
        <label htmlFor="current-password">Current password</label>
        <input id="current-password" type={showPasswords ? 'text' : 'password'} autoComplete="current-password" required value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} />
        <label htmlFor="new-password">New password</label>
        <input id="new-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={password} onChange={event => setPassword(event.target.value)} />
        <label htmlFor="confirm-password">Confirm new password</label>
        <input id="confirm-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={confirm} onChange={event => setConfirm(event.target.value)} />
        <button type="button" className="account-text-button" aria-pressed={showPasswords} onClick={() => setShowPasswords(value => !value)}>{showPasswords ? 'Hide passwords' : 'Show passwords'}</button>
        {mismatch && <p role="alert" className="account-error">Those passwords do not match.</p>}
        <button className="account-primary" type="submit" disabled={busy || !currentPassword || password.length < PASSWORD_MIN_LENGTH || confirm.length < PASSWORD_MIN_LENGTH}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
    </section>}
    <div className="account-session-actions">
      <h2>Sessions</h2>
      <p>End access here or sign out every other device.</p>
      <button className="account-secondary" type="button" disabled={busy} onClick={() => onSignOut('local')}>Sign out on this device</button>
      <button className="account-text-button" type="button" disabled={busy} onClick={() => onSignOut('global')}>Sign out on all devices</button>
    </div>
  </section>;
}
