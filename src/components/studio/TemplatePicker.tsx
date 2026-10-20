'use client';

import { ReactElement, useMemo, useState } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import type { CreatorProfile } from '@/lib/types';
import { normalizeHandle } from '@/lib/handles';
import { applyStarter, STARTER_CHOICES, starterLinkFields, type StarterKind } from '@/lib/studio/starters';
import { HandleField, type HandleAvailability } from './HandleField';
import { Field } from './Fields';
import { TemplatePickerPreview } from './TemplatePickerPreview';
import './studio-template-picker.css';

const PICKER_DONE_KEY = 'flought_studio_picker_done';

export function readPickerDone(profileId: string): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(`${PICKER_DONE_KEY}:${profileId}`) === '1';
}

export function markPickerDone(profileId: string): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(`${PICKER_DONE_KEY}:${profileId}`, '1');
}

interface Props {
  profile: CreatorProfile;
  savedUsername: string;
  skipCards: boolean;
  saving: boolean;
  onSave: () => Promise<boolean>;
  onApply: (profile: CreatorProfile, tab: 'Content' | 'Appearance') => void;
  onStarterSaved: () => void;
}

export function TemplatePicker({ profile, savedUsername, skipCards, saving, onSave, onApply, onStarterSaved }: Props): ReactElement {
  const [step, setStep] = useState<'choose' | 'details'>(skipCards ? 'details' : 'choose');
  const [kind, setKind] = useState<StarterKind>(skipCards ? 'blank' : 'stack');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState(profile.username);
  const [linkUrls, setLinkUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });

  const linkFields = useMemo(() => starterLinkFields(kind), [kind]);
  const handleReady = Boolean(normalizeHandle(username)) && handleGate.availability === 'available' && !handleGate.validationError;

  const finish = async (tab: 'Content' | 'Appearance'): Promise<void> => {
    setError('');
    if (!handleReady) {
      setError('Choose an available handle before continuing.');
      return;
    }
    setBusy(true);
    try {
      const handle = normalizeHandle(username) || undefined;
      const next = applyStarter(kind, profile, { displayName, username: handle, linkUrls });
      onApply(next, tab);
      const ok = await onSave();
      if (ok) {
        markPickerDone(profile.id);
        onStarterSaved();
      } else setError('Could not save yet. Fix any issues above and try again.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not apply this starter.');
    } finally {
      setBusy(false);
    }
  };

  if (step === 'choose') {
    return <div className="studio-starter-shell">
      <div className="studio-starter-intro"><h1>Choose a starting page.</h1><p>Pick a layout with suggested links you can edit, or start blank.</p></div>
      <div className="studio-starter-grid">
        {STARTER_CHOICES.map(choice => <button type="button" key={choice.kind} className="studio-starter-card"
          aria-pressed={kind === choice.kind} onClick={() => setKind(choice.kind)}>
          <TemplatePickerPreview kind={choice.kind} label={choice.label} />
          <span className="studio-starter-card-copy"><strong>{choice.label}</strong><span>{choice.description}</span></span>
          {kind === choice.kind && <span className="studio-starter-selected" aria-hidden><Check size={18} weight="bold" /></span>}
        </button>)}
      </div>
      <div className="studio-starter-actions">
        <button type="button" className="studio-primary" disabled={saving} onClick={() => setStep('details')}>Continue</button>
      </div>
    </div>;
  }

  return <div className="studio-starter-shell studio-starter-details">
    <div className="studio-starter-intro"><h1>Name your page.</h1><p>Add a display name, choose your handle, and paste the links you want live.</p></div>
    <div className="studio-starter-form">
      <Field label="Display name" value={displayName} maxLength={100} onChange={setDisplayName} />
      <HandleField username={username} profileId={profile.id} savedUsername={savedUsername} disabled={saving || busy}
        onChange={setUsername} onBlurSave={async () => false} onAvailabilityChange={setHandleGate} />
      {linkFields.length > 0 && <fieldset className="studio-starter-links"><legend>Suggested links</legend>
        {linkFields.map(field => <Field key={field.title} label={field.title} value={linkUrls[field.title] ?? ''} placeholder="https://"
          onChange={value => setLinkUrls(previous => ({ ...previous, [field.title]: value }))} />)}
      </fieldset>}
    </div>
    {error && <p className="studio-error" role="alert">{error}</p>}
    <div className="studio-starter-actions">
      {!skipCards && <button type="button" disabled={busy || saving} onClick={() => setStep('choose')}>Back</button>}
      <button type="button" className="studio-primary" disabled={busy || saving || !handleReady} onClick={() => void finish('Content')}>Continue</button>
      <button type="button" className="studio-starter-text" disabled={busy || saving || !handleReady} onClick={() => void finish('Appearance')}>Customize the look</button>
    </div>
  </div>;
}
