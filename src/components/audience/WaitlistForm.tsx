'use client';

import { useId, useState, type FormEvent, type ReactElement } from 'react';
import type { WaitlistAudience } from '@/lib/waitlist';

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'joined' } | { kind: 'error'; message: string };

interface WaitlistFormProps { audience: WaitlistAudience; source: string }

// A plain <form method="post"> first: with JavaScript off the browser posts it and follows the 303 back to the page.
// With JavaScript the same fields go as JSON and the answer appears in place.
export function WaitlistForm({ audience, source }: WaitlistFormProps): ReactElement {
  const id = useId();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (String(data.get('website') || '').trim()) { setStatus({ kind: 'joined' }); return; }
    setStatus({ kind: 'sending' });
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), audience, handle: data.get('handle'), source }),
      });
      if (response.ok) { form.reset(); setStatus({ kind: 'joined' }); return; }
      const payload = await response.json().catch(() => null) as { error?: unknown } | null;
      setStatus({ kind: 'error', message: typeof payload?.error === 'string' ? payload.error : 'We could not save that just now. Please try again shortly.' });
    } catch {
      setStatus({ kind: 'error', message: 'Could not reach Flought. Check your connection and try again.' });
    }
  }

  const sending = status.kind === 'sending';
  return <form className="aud-form" method="post" action="/api/waitlist" onSubmit={(event) => { void submit(event); }}>
    <input type="hidden" name="audience" value={audience} />
    <input type="hidden" name="source" value={source} />
    <div className="aud-field">
      <label htmlFor={`${id}-email`}>Your email</label>
      <input id={`${id}-email`} name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={254} placeholder="you@example.com" aria-describedby={`${id}-status`} />
    </div>
    <div className="aud-field">
      <label htmlFor={`${id}-handle`}>Hold a handle for me <span>(optional)</span></label>
      <div className="aud-handle"><span aria-hidden="true">flought.com/</span>
        <input id={`${id}-handle`} name="handle" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={60} placeholder="yourname" aria-describedby={`${id}-handle-hint`} /></div>
      <small id={`${id}-handle-hint`}>Letters, numbers, dots, underscores and hyphens.</small>
    </div>
    <div className="aud-hp" aria-hidden="true"><label>Leave this empty<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
    <button className="landing-button aud-submit" type="submit" disabled={sending}>{sending ? 'Joining…' : 'Join the waitlist'}</button>
    <p id={`${id}-status`} className="aud-status" data-state={status.kind} role="status" aria-live="polite">
      {status.kind === 'joined' && 'Thank you. You are on the list.'}
      {status.kind === 'error' && status.message}
    </p>
  </form>;
}
