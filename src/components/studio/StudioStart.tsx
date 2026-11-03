'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import { StudioGoogleButton } from '@/components/studio/StudioGoogleButton';
import { ACCOUNT_CREATE_STEPS, ACCOUNT_PASSWORD_HINT } from '@/lib/auth/copy';
import { isRecord } from '@/lib/handles';
import { passwordPolicyError, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/auth/password';
import { authRequestError } from '@/lib/auth/clientErrors';
import { safeAuthReturn } from '@/lib/auth/redirects';

/** `guestPage` is the dialog a signed-out visitor sees on Publish: their page waits in this browser, so the copy says how to keep it. */
export function StudioStart({ returnTo = '/studio?new=1', guestPage = false }: { returnTo?: string; guestPage?: boolean }): ReactElement {
  const [mode, setMode] = useState<'create' | 'return'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendingEmail, setPendingEmail] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const safeReturn = safeAuthReturn(returnTo);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (busy || pendingEmail) return;
    setBusy(true);
    setError('');
    try {
      const policyProblem = mode === 'create' ? passwordPolicyError(password, email) : null;
      if (policyProblem) throw new Error(policyProblem);
      const response = await fetch(mode === 'create' ? '/api/auth/sign-up' : '/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, next: safeReturn }),
      });
      const data: unknown = await response.json();
      if (!response.ok || !isRecord(data)) throw authRequestError(response, data, 'Could not open your page. Please try again.');
      if (mode === 'create') {
        if (response.status !== 202) throw new Error('We could not send the confirmation email. Please retry.');
        setPendingEmail(true);
        setPassword('');
        return;
      }
      window.location.assign(safeReturn);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open your page. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const Heading = guestPage ? 'h2' : 'h1';
  return <section className="studio-start" aria-labelledby="studio-start-title">
    <Heading id="studio-start-title">{mode === 'create' ? guestPage ? 'Create your account to publish.' : 'Create your page.' : 'Welcome back.'}</Heading>
    <p>{guestPage ? 'Your page is saved in this browser. Make an account and it goes with you.' : mode === 'create' ? 'Three short steps. Anyone can finish the first page.' : 'Use the email and password from when you created the page.'}</p>
    {mode === 'create' && <ol>{ACCOUNT_CREATE_STEPS.map(([title, detail]) => <li key={title}><span><strong>{title}</strong> {detail}</span></li>)}</ol>}
    <div className="studio-start-modes" role="group" aria-label="Account">
      <button type="button" disabled={busy} aria-pressed={mode === 'create'} onClick={() => { setMode('create'); setPendingEmail(false); setError(''); }}>New page</button>
      <button type="button" disabled={busy} aria-pressed={mode === 'return'} onClick={() => { setMode('return'); setPendingEmail(false); setError(''); }}>I already have one</button>
    </div>
    {pendingEmail ? <div role="status" aria-live="polite">
      <p>We sent a confirmation link to {email.trim()}.</p>
      <p>{guestPage ? 'Open it in this browser to keep your page. It can take a minute, and it may land in your spam folder.' : 'Open it to continue. It can take a minute, and it may land in your spam folder.'}</p>
      <a href={`/account?next=${encodeURIComponent(safeReturn)}`}>Open account to resend confirmation or recover access</a>
    </div> : <>
    <StudioGoogleButton next={safeReturn} />
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="studio-start-email">Email address</label>
      <input id="studio-start-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@email.com" />
      <label htmlFor="studio-start-password">Password</label>
      <div className="studio-start-field">
        <input id="studio-start-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} required minLength={mode === 'create' ? PASSWORD_MIN_LENGTH : 8} maxLength={PASSWORD_MAX_LENGTH} value={password} onChange={event => setPassword(event.target.value)} />
        <button type="button" className="studio-start-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button>
      </div>
      <button className="studio-primary" type="submit" disabled={busy || !email.trim() || password.length < (mode === 'create' ? PASSWORD_MIN_LENGTH : 8)}>{busy ? 'Opening…' : mode === 'create' ? 'Create my page' : 'Sign in'}</button>
      <p className="studio-start-hint">{mode === 'create' ? ACCOUNT_PASSWORD_HINT : 'Use the email and password you chose for Flought.'}</p>
    </form></>}
    {!pendingEmail && <p className="studio-start-hint"><a href={`/account?next=${encodeURIComponent(safeReturn)}`}>More sign-in and recovery options</a></p>}
    {error && <p className="studio-error" role="alert">{error}</p>}
  </section>;
}
