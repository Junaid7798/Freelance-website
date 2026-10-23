'use client';

import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple';
import { ProfileBlock } from '@/lib/types';
import { captureLead } from '@/lib/leads';
import { getButtonInlineStyle } from '@/lib/themePresets';
import { ProfileProps } from './types';

export function LeadCapture({ profile, block, preview = false, interactivePreview = false }: ProfileProps & { block: ProfileBlock }): ReactElement {
  const id = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const testMode = preview && interactivePreview;
  const disabled = (preview && !interactivePreview) || status === 'saving';
  const subscribe = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if ((preview && !interactivePreview) || status === 'saving') return;
    if (testMode) { setStatus('success'); setError(''); return; }
    setStatus('saving');
    setError('');
    try {
      const result = await captureLead(profile.username, email);
      if (!result.success) throw new Error(result.error || 'Your subscription could not be saved. Please try again.');
      setStatus('success');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Your subscription could not be saved. Please try again.');
      setStatus('error');
    }
  };
  return (
    <section className="profile-card profile-newsletter" style={getButtonInlineStyle(profile.themeConfig)}>
      <h2 className="profile-card-title"><EnvelopeSimple size={20} /> {block.title}</h2>
      {block.subtitle && <p className="profile-card-subtitle">{block.subtitle}</p>}
      {status === 'success' ? <p role="status">{testMode ? 'Preview only — not saved.' : 'You are subscribed.'}</p> : (
        <form onSubmit={subscribe} className="profile-newsletter-form">
          <label htmlFor={id}>Email address</label>
          <div className="profile-form-row">
            <input id={id} type="email" autoComplete="email" placeholder="your@email.com" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)} aria-describedby={error ? `${id}-error` : undefined}
              aria-invalid={status === 'error'} disabled={disabled} />
            <button type="submit" disabled={disabled}>{status === 'saving' ? 'Joining…' : status === 'error' ? 'Retry' : 'Join'}</button>
          </div>
          {preview && !interactivePreview && <p className="profile-form-note">Preview · subscriptions are disabled.</p>}
          {error && <p id={`${id}-error`} role="alert" className="profile-error">{error}</p>}
        </form>
      )}
    </section>
  );
}
