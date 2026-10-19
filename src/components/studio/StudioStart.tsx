'use client';

import { useState, type FormEvent, type ReactElement } from 'react';
import { isRecord } from '@/lib/handles';

const STEPS = [
  ['Use your email.', 'There is no password to remember.'],
  ['Open the link.', 'It brings you back here, on this device.'],
  ['Make the page.', 'Add your name and the first link, then publish.'],
] as const;

export function StudioStart({ confirming }: { confirming: boolean }): ReactElement {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const response = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, next: '/studio?new=1' }),
      });
      const data: unknown = await response.json();
      if (!response.ok || !isRecord(data)) throw new Error(isRecord(data) && typeof data.error === 'string' ? data.error : 'Could not send a sign-in link. Please try again.');
      setNotice('Check your email and open the link on this device. Studio will be waiting with a new page.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send a sign-in link. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return <section className="studio-start" aria-labelledby="studio-start-title">
    <h1 id="studio-start-title">{confirming ? 'Open the link in your email.' : 'Create your page.'}</h1>
    <p>{confirming ? 'Confirm that address, then Studio opens with a blank page ready to edit.' : 'Three short steps. Anyone can finish the first page.'}</p>
    <ol>{STEPS.map(([title, detail]) => <li key={title}><span><strong>{title}</strong> {detail}</span></li>)}</ol>
    <form onSubmit={event => void submit(event)}>
      <label htmlFor="studio-start-email">Email address</label>
      <input id="studio-start-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@email.com" />
      <button className="studio-primary" type="submit" disabled={busy || !email.trim()}>{busy ? 'Sending…' : confirming ? 'Send another link' : 'Email me a sign-in link'}</button>
      <p className="studio-start-hint">Use the same email whenever you come back. Your page stays with that address.</p>
    </form>
    {notice && <p className="studio-notice" role="status">{notice}</p>}
    {error && <p className="studio-error" role="alert">{error}</p>}
  </section>;
}
