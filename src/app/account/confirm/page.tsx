'use client';

import { useState, useSyncExternalStore, type ReactElement } from 'react';
import Link from 'next/link';
import { BrandIdentity } from '@/components/brand/BrandIdentity';
import { safeAuthReturn } from '@/lib/auth/redirects';
import '@/components/account/account.css';

type ConfirmType = 'signup' | 'magiclink' | 'email' | 'recovery';
interface ConfirmRequest { token_hash: string; type: ConfirmType; next: string }

function subscribeToLocation(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

function readRequest(search: string): ConfirmRequest | null {
  const params = new URLSearchParams(search);
  const tokenHash = params.get('token_hash') || '';
  const type = params.get('type');
  if (!tokenHash || (type !== 'signup' && type !== 'magiclink' && type !== 'email' && type !== 'recovery')) return null;
  return { token_hash: tokenHash, type, next: safeAuthReturn(params.get('next')) };
}

export default function AccountConfirmPage(): ReactElement {
  const search = useSyncExternalStore(subscribeToLocation, () => window.location.search, () => '');
  const hydrated = useSyncExternalStore(subscribeToLocation, () => true, () => false);
  const request = readRequest(search);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const message = error || (hydrated && !request ? 'This email link is incomplete. Request a fresh link from your account.' : '');

  async function confirmEmail(): Promise<void> {
    if (!request || busy) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/confirm-email', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
      const result: unknown = await response.json();
      if (!response.ok || !result || typeof result !== 'object' || !('next' in result) || typeof result.next !== 'string') {
        const message = result && typeof result === 'object' && 'error' in result && typeof result.error === 'string' ? result.error : 'The link could not be confirmed. Please request a new one.';
        throw new Error(message);
      }
      setComplete(true);
      window.location.assign(safeAuthReturn(result.next));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The link could not be confirmed. Please retry.'); }
    finally { setBusy(false); }
  }

  return <div className="account-page account-confirm-page">
    <a className="account-skip-link" href="#main-content">Skip to content</a>
    <header className="account-topbar"><Link href="/" aria-label="Flought home"><BrandIdentity size="nav" /></Link><Link className="account-home-link" href="/">Back to home</Link></header>
    <main id="main-content" tabIndex={-1} className="account-confirm-main">
      <section className="account-access" aria-labelledby="confirm-heading">
        <p className="account-kicker">FLOUGHT ACCOUNT</p>
        <h1 id="confirm-heading">{complete ? 'Confirmed' : request?.type === 'recovery' ? 'Continue password recovery' : 'Confirm your email'}</h1>
        <p className="account-lede">{request?.type === 'recovery' ? 'Confirm that you requested a password reset. The link is used only when you continue.' : 'Confirm your email to finish creating your Flought account.'}</p>
        {message && <p role="alert" className="account-error">{message}</p>}
        {request && <button className="account-primary" type="button" disabled={busy} onClick={() => void confirmEmail()}>{busy ? 'Confirming…' : request.type === 'recovery' ? 'Continue to password reset' : 'Confirm email'}</button>}
        <Link className="account-text-button" href="/account">Return to account</Link>
      </section>
    </main>
  </div>;
}
