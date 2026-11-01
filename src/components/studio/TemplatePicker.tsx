'use client';

import { ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import type { CreatorProfile } from '@/lib/types';
import { normalizeHandle } from '@/lib/handles';
import { seedPageLayout } from '@/lib/studio/pageLayout';
import { filterTemplates, getTemplateMetadata, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, type TemplateId, type TemplateProfession, type TemplateStyle } from '@/lib/templates/catalog';
import { applyTemplateStarter, getTemplateDefinition, setupInputFromFields } from '@/lib/templates/model';
import { applyStarterStyle, type StarterStyleRequest } from '@/lib/studio/starterStyle';
import { setupFieldError } from '@/lib/templates/starterConfiguration';
import type { TemplateSetupField } from '@/lib/templates/types';
import { imageUrl } from '@/lib/validation/values';
import { HandleField, type HandleAvailability } from './HandleField';
import { Field, Select, TextArea } from './Fields';
import { ImageUpload, type ImageBusyState } from './ImageUpload';
import { templateSetupField } from './templateSetupField';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { ContentLayout } from '@/lib/themeTypes';
import './studio-template-picker.css';

const completedProfileIds = new Set<string>();
export function readPickerDone(profileId: string): boolean { return completedProfileIds.has(profileId); }
export function markPickerDone(profileId: string): void { completedProfileIds.add(profileId); }

interface Props {
  profile: CreatorProfile;
  savedUsername: string;
  skipCards: boolean;
  initialTemplate?: TemplateId;
  /** Colours and type carried from the landing editor; applied only while the chosen template is still the one they were made for. */
  initialStyle?: StarterStyleRequest;
  visualDesignSelection?: { revision: VisualDesignRevision; purposeId: TemplateId; layout: ContentLayout };
  saving: boolean;
  commerceEnabled?: boolean;
  saveError?: string;
  onSave: () => Promise<boolean>;
  onApply: (profile: CreatorProfile, tab: 'Content' | 'Appearance') => void;
  onStarterSaved: (username: string, shop: boolean) => void;
}

type Step = 'choose' | 'details' | 'essentials';
interface SetupValues { fields: Record<string, string>; coverImageUrl?: string; }

function invalidImage(value: string | undefined): boolean {
  try { imageUrl(value); return false; } catch { return true; }
}

export function TemplatePicker({ profile, savedUsername, skipCards, initialTemplate, initialStyle, visualDesignSelection, saving, commerceEnabled = false, saveError, onSave, onApply, onStarterSaved }: Props): ReactElement {
  const initialProfile = useRef(profile);
  const title = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>(skipCards || initialTemplate || visualDesignSelection ? 'details' : 'choose');
  const [templateId, setTemplateId] = useState<TemplateId | null>(visualDesignSelection?.purposeId ?? initialTemplate ?? (skipCards ? null : 'canvas'));
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [setupByTemplate, setSetupByTemplate] = useState<Record<string, SetupValues>>({});
  const [imageStates, setImageStates] = useState<Record<string, ImageBusyState>>({});
  const [profession, setProfession] = useState<TemplateProfession | 'all'>('all');
  const [style, setStyle] = useState<TemplateStyle | 'all'>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [handleGate, setHandleGate] = useState<{ availability: HandleAvailability; validationError: string | null }>({ availability: 'idle', validationError: null });
  const template = getTemplateMetadata(templateId);
  const definition = useMemo(() => templateId ? getTemplateDefinition(templateId) : undefined, [templateId]);
  const fields = definition?.quickStartFields || [];
  const scope = `${profile.id}:${templateId || 'blank'}`;
  const setup = setupByTemplate[scope] || { fields: {} };
  const values = setup.fields;
  const fieldErrors = Object.fromEntries(fields.map(field => [field.key, setupFieldError(field, values[field.key] || '')]));
  const featuredImage = definition?.coverImageField ? undefined : fields.find(field => field.type === 'image');
  const optionalFields = fields.filter(field => field !== featuredImage && (field.optional || field.type === 'image'));
  const imageBusy = Object.values(imageStates).some(state => state !== 'idle');
  const blocked = busy || saving || imageBusy;
  const shopUnavailable = (templateId === 'shelf' || templateId === 'ledger') && !commerceEnabled;
  const choices = filterTemplates({ profession, style });
  const handleReady = Boolean(normalizeHandle(username)) && handleGate.availability === 'available' && !handleGate.validationError;
  const detailsReady = Boolean(displayName.trim()) && handleReady;
  useEffect(() => { title.current?.focus(); }, [step]);

  const imageState = (key: string, state: ImageBusyState): void => setImageStates(previous => previous[key] === state ? previous : { ...previous, [key]: state });
  const updateSetup = (patch: Partial<SetupValues>): void => setSetupByTemplate(previous => ({ ...previous,
    [scope]: { ...(previous[scope] || { fields: {} }), ...patch } }));
  const updateField = (key: string, value: string): void => setSetupByTemplate(previous => {
    const current = previous[scope] || { fields: {} };
    return { ...previous, [scope]: { ...current, fields: { ...current.fields, [key]: value } } };
  });

  const finish = async (): Promise<void> => {
    if (blocked) return;
    setError('');
    if (shopUnavailable) { setError('This shop design is not available on this server yet. Choose another template.'); return; }
    if (!detailsReady) { setStep('details'); setError('Add your name and an available handle before continuing.'); return; }
    if (invalidImage(avatarUrl)) { setStep('details'); setError('Fix or clear the profile photo URL before saving.'); return; }
    const fieldError = Object.values(fieldErrors).find(Boolean);
    if (invalidImage(setup.coverImageUrl) || fieldError) {
      setStep('essentials'); setError(`Fix or clear the highlighted fields before saving your draft. ${fieldError || 'Use a complete http or https image URL.'}`); return;
    }
    setBusy(true);
    try {
      const input = { displayName, username: normalizeHandle(username) || undefined, bio, avatarUrl, coverImageUrl: setup.coverImageUrl,
        blockValues: setupInputFromFields(fields, values) };
      const starter = visualDesignSelection && templateId
        ? (await import('@/lib/visualDesigns/starter')).applyVisualDesignStarter(visualDesignSelection.revision, templateId, initialProfile.current, input, visualDesignSelection.layout)
        : templateId ? applyStarterStyle(applyTemplateStarter(templateId, initialProfile.current, input), templateId, templateId === initialTemplate ? initialStyle : undefined)
        : { ...initialProfile.current, displayName: displayName.trim(), username: input.username || '', bio: bio.trim(), avatarUrl };
      const next = !templateId && commerceEnabled ? seedPageLayout(starter, 'blank') : starter;
      onApply(next, 'Content');
      if (!await onSave()) { setError('Could not save this draft. Your details are kept here; please try again.'); return; }
      markPickerDone(next.id);
      onStarterSaved(next.username, templateId === 'shelf' || templateId === 'ledger');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create this draft. Please try again.');
    } finally { setBusy(false); }
  };

  const field = (item: TemplateSetupField): ReactElement => templateSetupField(item, { value: values[item.key] || '', error: fieldErrors[item.key],
    operationKey: `${scope}:${item.key}`, onBusyChange: state => imageState(`${scope}:${item.key}`, state),
    onChange: value => updateField(item.key, value) });

  if (step === 'choose') return <div className="studio-starter-shell">
    <div className="studio-starter-intro"><h1 ref={title} tabIndex={-1}>Find your kind of page.</h1><p>Choose what you want your page to do. Its details can change with you.</p></div>
    <div className="studio-setup-filters"><Select label="Made for" value={profession} onChange={setProfession} options={[{ value: 'all', label: 'Every profession' }, ...TEMPLATE_PROFESSIONS.map(option => ({ value: option.id, label: option.label }))]} />
      <Select label="Visual style" value={style} onChange={setStyle} options={[{ value: 'all', label: 'Every style' }, ...TEMPLATE_STYLES.map(option => ({ value: option.id, label: option.label }))]} /></div>
    <div className="studio-starter-grid">{choices.map(choice => <button type="button" key={choice.id} disabled={blocked} className="studio-starter-card" aria-pressed={templateId === choice.id} onClick={() => { setTemplateId(choice.id); setError(''); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="studio-template-thumbnail" src={choice.thumbnail} alt={`${choice.name} page design`} width={390} height={650} loading="lazy" />
      <span className="studio-starter-card-copy"><strong>{choice.name}</strong><span>{choice.purpose}</span></span>
      {templateId === choice.id && <span className="studio-starter-selected" aria-hidden><Check size={18} weight="bold" /></span>}
    </button>)}</div>
    {!choices.length && <p role="status">No templates match both filters. <button type="button" onClick={() => { setProfession('all'); setStyle('all'); }}>Clear filters</button></p>}
    <div className="studio-starter-actions"><button type="button" className="studio-primary" disabled={blocked} onClick={() => setStep('details')}>Make it yours</button><button type="button" disabled={blocked} onClick={() => { setTemplateId(null); setStep('details'); }}>Start with a blank page</button></div>
  </div>;

  return <div className="studio-starter-shell studio-starter-details">
    <ol className="studio-setup-progress" aria-label="Page setup"><li aria-current={step === 'details' ? 'step' : undefined}>1. Your details</li><li aria-current={step === 'essentials' ? 'step' : undefined}>2. Essentials</li></ol>
    <div className="studio-starter-intro"><h1 ref={title} tabIndex={-1}>{step === 'details' ? 'Your page starts with you.' : 'Give it a first purpose.'}</h1><p>{template ? `${template.name} is your starting point. ` : ''}{step === 'details' ? 'Add a name and address. Everything else can wait.' : 'Add the essentials for your page. Unfinished sections stay hidden until you set them up.'}</p></div>
    {shopUnavailable && <p className="studio-error" role="status">This shop design is not available on this server yet. Choose another template.</p>}
    <fieldset className="studio-starter-form" disabled={busy || saving}>
      {step === 'details' ? <>
        <Field label="Display name" value={displayName} maxLength={100} onChange={setDisplayName} required />
        <HandleField username={username} profileId={profile.id} savedUsername={savedUsername} disabled={saving || busy} onChange={setUsername} onAvailabilityChange={setHandleGate} />
        <details className="studio-setup-optional" open={invalidImage(avatarUrl) ? true : undefined}><summary>Add a photo & bio <span>Optional</span></summary><ImageUpload label="Profile photo" value={avatarUrl} onChange={setAvatarUrl} crop operationKey={`${profile.id}:identity:avatar`} onBusyChange={state => imageState('avatar', state)} /><TextArea label="A little about you" value={bio} maxLength={500} onChange={setBio} /></details>
      </> : <>
        {fields.filter(item => !item.optional && item.type !== 'image').map(field)}
        {definition?.coverImageField && <div><ImageUpload key={`${scope}:cover`} label={definition.coverImageField.label} value={setup.coverImageUrl || ''}
          onChange={coverImageUrl => updateSetup({ coverImageUrl })} crop cropAspect={definition.coverImageField.aspect}
          operationKey={`${scope}:cover`} onBusyChange={state => imageState(`${scope}:cover`, state)} />
          <p className="studio-hint">{definition.coverImageField.hint || 'Optional. Add your own cover image, or finish without one.'}</p></div>}
        {featuredImage && field(featuredImage)}
        {optionalFields.length > 0 && <details className="studio-setup-optional" open={optionalFields.some(item => fieldErrors[item.key]) ? true : undefined}><summary>A few more details <span>Optional</span></summary>{optionalFields.map(field)}</details>}
        {(templateId === 'shelf' || templateId === 'ledger') && <p className="studio-hint">{commerceEnabled
          ? 'After saving, choose Product in Content to add your first item and its details.'
          : 'Product editing is not available on this server yet.'}</p>}
        {!fields.length && templateId !== 'shelf' && templateId !== 'ledger' && <p>You have a clean page to start from. Add your first link in Studio.</p>}
      </>}
    </fieldset>
    {imageBusy && <p className="studio-hint" role="status">{Object.values(imageStates).includes('uploading') ? 'Wait for your image upload to finish before continuing.' : 'Finish or cancel your image crop before continuing.'}</p>}
    {(saveError || error) && <p className="studio-error" role="alert">{error || saveError}</p>}
    <div className="studio-starter-actions">
      <button type="button" disabled={blocked} onClick={() => setStep(step === 'details' ? 'choose' : 'details')}>{step === 'details' ? 'Change template' : 'Back'}</button>
      {step === 'details' ? <button type="button" className="studio-primary" disabled={blocked || !detailsReady || shopUnavailable} onClick={() => { setError(''); setStep('essentials'); }}>Continue to essentials</button>
        : <><button type="button" disabled={blocked || shopUnavailable} onClick={() => void finish()}>Finish later</button><button type="button" className="studio-primary" disabled={blocked || shopUnavailable} onClick={() => void finish()}>{busy || saving ? 'Saving your draft…' : 'Save draft & open Studio'}</button></>}
    </div>
    <p className="studio-hint">This saves a private draft. Publish when you are ready.{step === 'essentials' && ' Finish later keeps everything you have entered; complete unfinished sections in Studio.'}</p>
  </div>;
}
