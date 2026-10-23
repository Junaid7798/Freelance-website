'use client';

import { ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import type { CreatorProfile } from '@/lib/types';
import { normalizeHandle } from '@/lib/handles';
import { filterTemplates, getTemplateMetadata, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, type TemplateId, type TemplateProfession, type TemplateStyle } from '@/lib/templates/catalog';
import { applyTemplateStarter, getTemplateDefinition, setupInputFromFields } from '@/lib/templates/model';
import { HandleField, type HandleAvailability } from './HandleField';
import { Field, Select, TextArea } from './Fields';
import { ImageUpload } from './ImageUpload';
import './studio-template-picker.css';

const completedProfileIds = new Set<string>();
export function readPickerDone(profileId: string): boolean { return completedProfileIds.has(profileId); }
export function markPickerDone(profileId: string): void { completedProfileIds.add(profileId); }

interface Props {
  profile: CreatorProfile;
  savedUsername: string;
  skipCards: boolean;
  initialTemplate?: TemplateId;
  saving: boolean;
  saveError?: string;
  onSave: () => Promise<boolean>;
  onApply: (profile: CreatorProfile, tab: 'Content' | 'Appearance') => void;
  onStarterSaved: (username: string) => void;
}

type Step = 'choose' | 'details' | 'essentials';

export function TemplatePicker({ profile, savedUsername, skipCards, initialTemplate, saving, saveError, onSave, onApply, onStarterSaved }: Props): ReactElement {
  const initialProfile = useRef(profile);
  const title = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>(skipCards || initialTemplate ? 'details' : 'choose');
  const [templateId, setTemplateId] = useState<TemplateId | null>(initialTemplate ?? (skipCards ? null : 'canvas'));
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [values, setValues] = useState<Record<string, string>>({});
  const [profession, setProfession] = useState<TemplateProfession | 'all'>('all');
  const [style, setStyle] = useState<TemplateStyle | 'all'>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });
  const template = getTemplateMetadata(templateId);
  const fields = useMemo(() => templateId ? getTemplateDefinition(templateId).quickStartFields : [], [templateId]);
  const choices = filterTemplates({ profession, style });
  const handleReady = Boolean(normalizeHandle(username)) && handleGate.availability === 'available' && !handleGate.validationError;
  const detailsReady = Boolean(displayName.trim()) && handleReady;
  useEffect(() => { title.current?.focus(); }, [step]);

  const finish = async (later = false): Promise<void> => {
    setError('');
    if (!detailsReady) { setStep('details'); setError('Add your name and an available handle before continuing.'); return; }
    setBusy(true);
    try {
      const input = { displayName, username: normalizeHandle(username) || undefined, bio, avatarUrl,
        blockValues: setupInputFromFields(fields, later ? {} : values) };
      const next = templateId ? applyTemplateStarter(templateId, initialProfile.current, input)
        : { ...initialProfile.current, displayName: displayName.trim(), username: input.username || '', bio: bio.trim(), avatarUrl };
      onApply(next, 'Content');
      if (!await onSave()) { setError('Could not save this draft. Your details are kept here; please try again.'); return; }
      markPickerDone(next.id);
      onStarterSaved(next.username);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create this draft. Please try again.');
    } finally { setBusy(false); }
  };

  const field = (item: typeof fields[number]): ReactElement => <Field key={item.key} label={item.label}
    type={item.type === 'date' ? 'date' : !item.type || item.type === 'url' || item.type === 'media' ? 'url' : 'text'}
    value={values[item.key] ?? ''} maxLength={!item.type || item.type === 'url' || item.type === 'media' ? 2048 : item.property === 'title' ? 150 : 300}
    placeholder={!item.type || item.type === 'url' || item.type === 'media' ? 'https://' : undefined}
    hint={item.hint || (item.type === 'media' ? 'Paste your episode or video link. Supported players are recognized automatically; other sites open as a link.' : undefined)}
    onChange={value => setValues(previous => ({ ...previous, [item.key]: value }))} />;

  if (step === 'choose') return <div className="studio-starter-shell">
    <div className="studio-starter-intro"><h1 ref={title} tabIndex={-1}>Find your kind of page.</h1><p>Choose what you want your page to do. Its details can change with you.</p></div>
    <div className="studio-setup-filters"><Select label="Made for" value={profession} onChange={setProfession} options={[{ value: 'all', label: 'Every profession' }, ...TEMPLATE_PROFESSIONS.map(option => ({ value: option.id, label: option.label }))]} />
      <Select label="Visual style" value={style} onChange={setStyle} options={[{ value: 'all', label: 'Every style' }, ...TEMPLATE_STYLES.map(option => ({ value: option.id, label: option.label }))]} /></div>
    <div className="studio-starter-grid">{choices.map(choice => <button type="button" key={choice.id} className="studio-starter-card" aria-pressed={templateId === choice.id} onClick={() => { setTemplateId(choice.id); setError(''); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="studio-template-thumbnail" src={choice.thumbnail} alt={`${choice.name} page design`} width={390} height={650} loading="lazy" />
      <span className="studio-starter-card-copy"><strong>{choice.name}</strong><span>{choice.purpose}</span></span>
      {templateId === choice.id && <span className="studio-starter-selected" aria-hidden><Check size={18} weight="bold" /></span>}
    </button>)}</div>
    {!choices.length && <p role="status">No templates match both filters. <button type="button" onClick={() => { setProfession('all'); setStyle('all'); }}>Clear filters</button></p>}
    <div className="studio-starter-actions"><button type="button" className="studio-primary" disabled={saving} onClick={() => setStep('details')}>Make it yours</button><button type="button" onClick={() => { setTemplateId(null); setStep('details'); }}>Start with a blank page</button></div>
  </div>;

  return <div className="studio-starter-shell studio-starter-details">
    <ol className="studio-setup-progress" aria-label="Page setup"><li aria-current={step === 'details' ? 'step' : undefined}>1. Your details</li><li aria-current={step === 'essentials' ? 'step' : undefined}>2. Essentials</li></ol>
    <div className="studio-starter-intro"><h1 ref={title} tabIndex={-1}>{step === 'details' ? 'Your page starts with you.' : 'Give it a first purpose.'}</h1><p>{template ? `${template.name} is your starting point. ` : ''}{step === 'details' ? 'Add a name and address. Everything else can wait.' : 'Add the essentials for your page. Unfinished sections stay hidden until you set them up.'}</p></div>
    <fieldset className="studio-starter-form" disabled={busy || saving}>
      {step === 'details' ? <>
        <Field label="Display name" value={displayName} maxLength={100} onChange={setDisplayName} required />
        <HandleField username={username} profileId={profile.id} savedUsername={savedUsername} disabled={saving || busy} onChange={setUsername} onBlurSave={async () => false} onAvailabilityChange={setHandleGate} />
        <details className="studio-setup-optional"><summary>Add a photo & bio <span>Optional</span></summary><ImageUpload label="Profile photo" value={avatarUrl} onChange={setAvatarUrl} crop /><TextArea label="A little about you" value={bio} maxLength={500} onChange={setBio} /></details>
      </> : <>
        {fields.filter(item => !item.optional).map(field)}
        {fields.some(item => item.optional) && <details className="studio-setup-optional"><summary>A few more details <span>Optional</span></summary>{fields.filter(item => item.optional).map(field)}</details>}
        {!fields.length && <p>You have a clean page to start from. Add your first link in Studio.</p>}
      </>}
    </fieldset>
    {(saveError || error) && <p className="studio-error" role="alert">{error || saveError}</p>}
    <div className="studio-starter-actions">
      <button type="button" disabled={busy || saving} onClick={() => setStep(step === 'details' ? 'choose' : 'details')}>{step === 'details' ? 'Change template' : 'Back'}</button>
      {step === 'details' ? <button type="button" className="studio-primary" disabled={busy || saving || !detailsReady} onClick={() => { setError(''); setStep('essentials'); }}>Continue to essentials</button>
        : <><button type="button" disabled={busy || saving} onClick={() => void finish(true)}>Finish later</button><button type="button" className="studio-primary" disabled={busy || saving} onClick={() => void finish()}>{busy || saving ? 'Saving your draft…' : 'Save draft & open Studio'}</button></>}
    </div>
    <p className="studio-hint">This saves a private draft. Publish when you are ready.{step === 'essentials' && ' Finish later saves your details; add these sections in Studio.'}</p>
  </div>;
}
