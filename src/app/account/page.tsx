'use client';

import { useState, type ReactElement } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAccount } from '@/components/account/useAccount';
import '@/components/account/account.css';

export default function AccountPage(): ReactElement {
  const { state, busy, notice, preview, signIn, signOut, claim } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return <div className="account-page">
    <Navbar />
    <main className="account-main">
      <h1>A home for your pages.</h1>
      <p className="account-intro">Save your work to an account and pick it up on another device.</p>
      {state.loading ? <p role="status">Opening your account…</p> : <section className="account-panel" aria-labelledby="account-heading">
        <h2 id="account-heading">{state.user ? 'Your account' : 'Sign in'}</h2>
        {state.user ? <>
          <p>{state.user.email}</p>
          {!state.user.confirmed && <p>Confirm your email before saving pages to this account.</p>}
          <button type="button" disabled={busy} onClick={() => void signOut()}>Sign out on this device</button>
        </> : state.enabled ? <form onSubmit={event => { event.preventDefault(); void signIn(email, password); }}>
          <label htmlFor="account-email">Email address</label>
          <input id="account-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
          <label htmlFor="account-password">Password</label>
          <input id="account-password" type="password" autoComplete="current-password" required minLength={8} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} />
          <button className="account-primary" disabled={busy || !email.trim() || password.length < 8}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="account-hint">Use the same email and password whenever you come back. New here? Create a page in Studio.</p>
        </form> : <p>Sign-in is unavailable right now. You can keep editing in this browser and return here later.</p>}
      </section>}
      {state.user?.confirmed && preview && !preview.alreadyClaimed && preview.profiles.length > 0 && <section className="account-panel" aria-labelledby="transfer-heading">
        <h2 id="transfer-heading">Keep these pages with you.</h2>
        <p>This browser owns the pages below. Connect them and their subscribers to this account so you can return from another device.</p>
        <ul>{preview.profiles.map(profile => <li key={profile.handle}>{profile.displayName} <span>@{profile.handle}</span></li>)}</ul>
        <p className="account-hint">Includes {preview.assetCount} uploaded image{preview.assetCount === 1 ? '' : 's'}. Your published pages keep their current appearance.</p>
        <button className="account-primary" type="button" disabled={busy} onClick={() => void claim()}>{busy ? 'Connecting…' : 'Connect these pages'}</button>
      </section>}
      {(state.error || notice) && <p role={state.error ? 'alert' : 'status'} className={state.error ? 'account-error' : 'account-notice'}>{state.error || notice}</p>}
      <Link className="account-studio" href="/studio">Return to Studio ↗</Link>
    </main>
    <Footer />
  </div>;
}
