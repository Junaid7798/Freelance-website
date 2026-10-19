'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import { isRecord } from '@/lib/handles';

const STEPS = [
  ['Choose an email and a password.', 'This is how you come back. Nothing is sent to your inbox.'],
  ['Open Studio.', 'Your page stays with that email on any device.'],
  ['Make the page.', 'Add your name and the first link, then publish.'],
] as const;

export function StudioStart(): ReactElement {
  const [mode, setMode] = useState<'create' | 'return'>('create');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(mode === 'create' ? '/api/auth/sign-up' : '/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data: unknown = await response.json();
      if (!response.ok || !isRecord(data)) throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not open your page. Please try again.');
      window.location.assign(mode === 'create' ? '/studio?new=1' : '/studio');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open your page. Please try again.');
      setBusy(false);
    }
  };

  return <section className="studio-start" aria-labelledby="studio-start-title">
    <h1 id="studio-start-title">{mode === 'create' ? 'Create your page.' : 'Welcome back.'}</h1>
    <p>{mode === 'create' ? 'Three short steps. Anyone can finish the first page.' : 'Use the email and password from when you created the page.'}</p>
    {mode === 'create' && <ol>{STEPS.map(([title, detail]) => <li key={title}><span><strong>{title}</strong> {detail}</span></li>)}</ol>}
    <div className="studio-start-modes" role="group" aria-label="Account">
      <button type="button" aria-pressed={mode === 'create'} onClick={() => { setMode('create'); setError(''); }}>New page</button>
      <button type="button" aria-pressed={mode === 'return'} onClick={() => { setMode('return'); setError(''); }}>I already have one</button>
    </div>
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="studio-start-email">Email address</label>
      <input id="studio-start-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@email.com" />
      <label htmlFor="studio-start-password">Password</label>
      <input id="studio-start-password" type="password" autoComplete={mode === 'create' ? 'new-password' : 'current-password'} required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} />
      <button className="studio-primary" type="submit" disabled={busy || !email.trim() || password.length < 8}>{busy ? 'Opening…' : mode === 'create' ? 'Create my page' : 'Sign in'}</button>
      <p className="studio-start-hint">At least 8 characters. Use the same email and password whenever you come back.</p>
    </form>
    {error && <p className="studio-error" role="alert">{error}</p>}
  </section>;
}
