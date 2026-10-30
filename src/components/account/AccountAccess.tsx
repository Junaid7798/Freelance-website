'use client';

import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ACCOUNT_FORGOT_PROMPT, ACCOUNT_PASSWORD_HINT, ACCOUNT_RESEND_SENT, ACCOUNT_RESET_EMAIL_HINT, ACCOUNT_SIGNIN_UNCONFIRMED_HINT } from '@/lib/auth/copy';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth/password';
import type { AccountHelp } from '@/components/account/useAccount';
import { useResendCooldown } from '@/components/account/useResendCooldown';

export type AccountMode = 'sign-in' | 'sign-up' | 'forgot-password' | 'check-email' | 'legacy-upgrade';
interface Props {
  mode: AccountMode;
  email: string;
  password: string;
  pendingEmail: string;
  pendingEmailAction: 'confirmation' | 'recovery' | '';
  error: string;
  notice: string;
  busy: boolean;
  googleEnabled: boolean;
  signupEnabled: boolean;
  next: string;
  onEmail: (value: string) => void;
  onPassword: (value: string) => void;
  onMode: (mode: AccountMode) => void;
  onSignIn: (event: FormEvent<HTMLFormElement>) => void;
  onSignUp: (event: FormEvent<HTMLFormElement>) => void;
  onReset: (event: FormEvent<HTMLFormElement>) => void;
  help: AccountHelp;
  /** When the last email went out; drives the resend cooldown. */
  sentAt: number;
  onResend: () => Promise<boolean>;
  onResendEmail: (email: string) => Promise<boolean>;
}

/** A shape check only (one @, a dot after it, no spaces); the server validates the address. Written without a backtracking pattern. */
function looksLikeEmail(value: string): boolean {
  const at = value.indexOf('@');
  if (at < 1 || at !== value.lastIndexOf('@') || /\s/.test(value)) return false;
  const dot = value.indexOf('.', at + 2);
  return dot !== -1 && dot < value.length - 1;
}

export function AccountAccess(props: Props): ReactElement {
  const [showPassword, setShowPassword] = useState(false);
  const [resends, setResends] = useState(0);
  const [helpError, setHelpError] = useState('');
  const { pendingEmail, onMode, sentAt } = props;
  useEffect(() => { if (pendingEmail) onMode('check-email'); }, [pendingEmail, onMode]);
  const { cooldown, label: resendLabel } = useResendCooldown(sentAt, props.busy);
  async function resendFromCheckEmail(): Promise<void> {
    if (cooldown > 0 || props.busy) return;
    if (await props.onResend()) setResends(count => count + 1);
  }
  async function resendFromHelp(): Promise<void> {
    if (cooldown > 0 || props.busy) return;
    if (!looksLikeEmail(props.email.trim())) { setHelpError('Enter your email above first, then request the link.'); return; }
    setHelpError('');
    await props.onResendEmail(props.email.trim());
  }
  const heading = props.mode === 'legacy-upgrade' ? 'Secure your account' : props.mode === 'sign-up' ? 'Create your account'
    : props.mode === 'forgot-password' ? 'Reset your password' : props.mode === 'check-email' ? 'Check your email' : 'Welcome back';
  const action = props.mode === 'sign-up' ? props.onSignUp : props.mode === 'forgot-password' || props.mode === 'legacy-upgrade' ? props.onReset : props.onSignIn;
  const googleHref = `/api/auth/google?next=${encodeURIComponent(props.next)}`;

  return <section className="account-access" aria-labelledby="account-heading">
    <h1 id="account-heading">{heading}</h1>
    <p className="account-lede">{props.mode === 'check-email'
      ? props.pendingEmailAction === 'recovery' ? `If ${props.pendingEmail} has an account, a reset link is on its way.` : `We sent a confirmation link to ${props.pendingEmail}.`
      : 'Your page, ready when you are.'}</p>
    {props.error && <p role="alert" className="account-error">{props.error}</p>}
    {props.error && props.mode === 'sign-in' && props.help && <div className="account-help">
      <p>{props.help === 'credentials' ? ACCOUNT_SIGNIN_UNCONFIRMED_HINT : 'Enter your email below and we will send a fresh confirmation link.'}</p>
      <button className="account-secondary" type="button" disabled={props.busy || cooldown > 0} onClick={() => void resendFromHelp()}>{resendLabel('Send a new confirmation link')}</button>
      {helpError && <p role="alert" className="account-hint">{helpError}</p>}
    </div>}
    {props.notice && props.mode !== 'check-email' && <p role="status" aria-live="polite" className="account-notice">{props.notice}</p>}
    {props.mode === 'sign-up' && !props.signupEnabled && <p role="status" className="account-availability">New account creation is temporarily unavailable. Sign-in and recovery are still available.</p>}

    {props.mode === 'check-email' ? <div className="account-check-email">
      <p className="account-hint">It can take a minute to arrive. If you do not see it, look in your spam folder.</p>
      <button className="account-secondary" type="button" disabled={props.busy || cooldown > 0} onClick={() => void resendFromCheckEmail()}>{resendLabel(props.pendingEmailAction === 'recovery' ? 'Resend reset email' : 'Resend email')}</button>
      <p role="status" aria-live="polite" className="account-sent">{resends > 0 ? (resends > 1 ? ACCOUNT_RESEND_SENT.replace('Sent.', 'Sent again.') : ACCOUNT_RESEND_SENT) : ''}</p>
      <button className="account-text-button" type="button" onClick={() => props.onMode('sign-in')}>Back to sign in</button>
    </div> : <>
      {props.mode !== 'forgot-password' && props.mode !== 'legacy-upgrade' && props.googleEnabled && <>
        <a className="account-google" href={googleHref}><Image src="/assets/brand/google-g.png" alt="" width={20} height={20} />Continue with Google</a>
        <div className="account-divider"><span>or email</span></div>
      </>}
      {props.mode !== 'forgot-password' && props.mode !== 'legacy-upgrade' && !props.googleEnabled && <p className="account-google-unavailable">Google sign-in is not available yet.</p>}
      {props.mode === 'legacy-upgrade' && <p className="account-hint">Confirm your email and choose a new password. Your pages and current subscription stay available.</p>}
      <form onSubmit={action}>
        <label htmlFor="account-email">Email</label>
        <input id="account-email" name="email" type="email" autoComplete="email" required maxLength={254} value={props.email} readOnly={props.mode === 'legacy-upgrade'} onChange={event => props.onEmail(event.target.value)} placeholder="you@yourdomain.com" />
        {props.mode !== 'forgot-password' && props.mode !== 'legacy-upgrade' && <>
          <label htmlFor="account-password">Password</label>
          <div className="account-password-field">
            <input id="account-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={props.mode === 'sign-in' ? 'current-password' : 'new-password'} required minLength={props.mode === 'sign-in' ? 8 : PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={props.password} onChange={event => props.onPassword(event.target.value)} placeholder="Enter your password" />
            <button type="button" className="account-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
        </>}
        {props.mode === 'sign-in' && <button type="button" className="account-text-button" onClick={() => props.onMode('forgot-password')}>{ACCOUNT_FORGOT_PROMPT}</button>}
        <button className="account-primary" disabled={props.busy || (props.mode === 'sign-up' && !props.signupEnabled)}>{props.busy ? 'Please wait…' : props.mode === 'forgot-password' ? 'Send reset link' : props.mode === 'legacy-upgrade' ? 'Email secure-account link' : props.mode === 'sign-in' ? 'Sign in' : 'Create account'}</button>
        <p className="account-hint">{props.mode === 'forgot-password' ? ACCOUNT_RESET_EMAIL_HINT : props.mode === 'legacy-upgrade' ? 'We will email a secure link to the address on this account.' : props.mode === 'sign-in' ? 'Use the email and password you chose for Flought.' : ACCOUNT_PASSWORD_HINT}</p>
      </form>
      {props.mode !== 'legacy-upgrade' && <p className="account-switch">{props.mode === 'sign-in' ? <>New to Flought? <button type="button" onClick={() => props.onMode('sign-up')}>Create an account</button></> : <>Already have an account? <button type="button" onClick={() => props.onMode('sign-in')}>Sign in</button></>}</p>}
      {props.mode === 'forgot-password' && <button type="button" className="account-text-button" onClick={() => props.onMode('sign-in')}>Back to sign in</button>}
      {props.mode === 'legacy-upgrade' && <button type="button" className="account-text-button" onClick={() => props.onMode('sign-in')}>Back to sign in</button>}
    </>}
    <footer className="account-legal"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></footer>
  </section>;
}
