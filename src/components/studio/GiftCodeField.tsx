import { useState, type ReactElement } from 'react';
import { Section } from './Fields';

export function GiftCodeField({ savedUsername, disabled }: { savedUsername: string; disabled: boolean }): ReactElement {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const handle = savedUsername.trim().replace(/^@/, '');

  async function redeem(): Promise<void> {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/gifts/redeem', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, handle }),
      });
      const body = await response.json() as { error?: string; validUntil?: string };
      if (!response.ok) throw new Error(body.error || 'That code could not be applied.');
      const until = body.validUntil ? new Date(body.validUntil).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'next year';
      setMessage(`Pro is on @${handle} until ${until}. Reloading…`);
      window.setTimeout(() => window.location.reload(), 600);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That code could not be applied.');
    } finally { setBusy(false); }
  }

  return <Section title="Gift code" description="A gift year adds more links, schedules, search text, pixels, analytics, and the subscriber list. The Flought name stays, and a custom domain is not included.">
    {handle ? <>
      <label className="studio-field" htmlFor="studio-gift-code"><span>Code</span>
        <input id="studio-gift-code" value={code} autoComplete="off" spellCheck={false} maxLength={20} placeholder="FL-XXXX-XXXX"
          disabled={disabled || busy} onChange={(event) => setCode(event.target.value.toUpperCase())} />
      </label>
      <button type="button" className="studio-primary" disabled={disabled || busy || code.trim().length < 10} onClick={() => void redeem()}>{busy ? 'Applying…' : 'Apply one free year'}</button>
      <p className="studio-hint">Applies to @{handle}. Save the page to this account before using a code.</p>
      {message && <p className="studio-hint" role="status">{message}</p>}
      {error && <p className="studio-error" role="alert">{error}</p>}
    </> : <p className="studio-hint">Save this page to your account, then enter a gift code here.</p>}
  </Section>;
}
