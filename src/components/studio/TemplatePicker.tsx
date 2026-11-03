'use client';

import { ReactElement, Ref, useEffect, useMemo, useRef, useState } from 'react';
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
import { StartTemplateCard } from './StudioPageChrome';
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

type Definition = ReturnType<typeof getTemplateDefinition> | undefined;
type FieldErrors = Record<string, string>;
type StarterInput = Parameters<typeof applyTemplateStarter>[2];

const isShopTemplate = (templateId: TemplateId | null): boolean => templateId === 'shelf' || templateId === 'ledger';

function initialStepFor(skipCards: boolean, initialTemplate: TemplateId | undefined, visualDesignSelection: Props['visualDesignSelection']): Step {
  return skipCards || initialTemplate || visualDesignSelection ? 'details' : 'choose';
}

function initialTemplateFor(skipCards: boolean, initialTemplate: TemplateId | undefined, visualDesignSelection: Props['visualDesignSelection']): TemplateId | null {
  return visualDesignSelection?.purposeId ?? initialTemplate ?? (skipCards ? null : 'canvas');
}

interface DraftCheck { shopUnavailable: boolean; detailsReady: boolean; avatarUrl: string; coverImageUrl: string | undefined; fieldErrors: FieldErrors }

/** The first thing stopping a draft from being created, and the step that fixes it; null when nothing does. */
function draftProblem({ shopUnavailable, detailsReady, avatarUrl, coverImageUrl, fieldErrors }: Readonly<DraftCheck>): { step?: Step; message: string } | null {
  if (shopUnavailable) return { message: 'This shop design is not available on this server yet. Choose another template.' };
  if (!detailsReady) return { step: 'details', message: 'Add your name and an available handle before continuing.' };
  if (invalidImage(avatarUrl)) return { step: 'details', message: 'Fix or clear the profile photo URL before saving.' };
  const fieldError = Object.values(fieldErrors).find(Boolean);
  if (invalidImage(coverImageUrl) || fieldError) {
    return { step: 'essentials', message: `Fix or clear the highlighted fields before saving your draft. ${fieldError || 'Use a complete http or https image URL.'}` };
  }
  return null;
}

interface DraftSources {
  templateId: TemplateId | null; visualDesignSelection: Props['visualDesignSelection']; initialProfile: CreatorProfile; initialTemplate: TemplateId | undefined;
  initialStyle: StarterStyleRequest | undefined; commerceEnabled: boolean; input: StarterInput; displayName: string; bio: string; avatarUrl: string;
}

async function starterFor({ templateId, visualDesignSelection, initialProfile, initialTemplate, initialStyle, input, displayName, bio, avatarUrl }: Readonly<DraftSources>): Promise<CreatorProfile> {
  if (visualDesignSelection && templateId) {
    return (await import('@/lib/visualDesigns/starter')).applyVisualDesignStarter(visualDesignSelection.revision, templateId, initialProfile, input, visualDesignSelection.layout);
  }
  if (templateId) return applyStarterStyle(applyTemplateStarter(templateId, initialProfile, input), templateId, templateId === initialTemplate ? initialStyle : undefined);
  return { ...initialProfile, displayName: displayName.trim(), username: input?.username || '', bio: bio.trim(), avatarUrl };
}

async function draftFrom(sources: Readonly<DraftSources>): Promise<CreatorProfile> {
  const starter = await starterFor(sources);
  return !sources.templateId && sources.commerceEnabled ? seedPageLayout(starter, 'blank') : starter;
}

interface FinishDeps {
  blocked: boolean; shopUnavailable: boolean; detailsReady: boolean; fieldErrors: FieldErrors; setup: SetupValues; fields: TemplateSetupField[]; values: Record<string, string>;
  displayName: string; username: string; bio: string; avatarUrl: string; sources: Pick<DraftSources, 'templateId' | 'visualDesignSelection' | 'initialProfile' | 'initialTemplate' | 'initialStyle' | 'commerceEnabled'>;
  setStep: (step: Step) => void; setError: (message: string) => void; setBusy: (busy: boolean) => void;
  onApply: Props['onApply']; onSave: Props['onSave']; onStarterSaved: Props['onStarterSaved'];
}

async function runFinish(deps: Readonly<FinishDeps>): Promise<void> {
  const { blocked, setup, fields, values, displayName, username, bio, avatarUrl, sources, setStep, setError, setBusy, onApply, onSave, onStarterSaved } = deps;
  if (blocked) return;
  setError('');
  const problem = draftProblem({ shopUnavailable: deps.shopUnavailable, detailsReady: deps.detailsReady, avatarUrl, coverImageUrl: setup.coverImageUrl, fieldErrors: deps.fieldErrors });
  if (problem) {
    if (problem.step) setStep(problem.step);
    setError(problem.message);
    return;
  }
  setBusy(true);
  try {
    const input = { displayName, username: normalizeHandle(username) || undefined, bio, avatarUrl, coverImageUrl: setup.coverImageUrl,
      blockValues: setupInputFromFields(fields, values) };
    const next = await draftFrom({ ...sources, input, displayName, bio, avatarUrl });
    onApply(next, 'Content');
    if (!await onSave()) { setError('Could not save this draft. Your details are kept here; please try again.'); return; }
    markPickerDone(next.id);
    onStarterSaved(next.username, isShopTemplate(sources.templateId));
  } catch (caught) {
    setError(caught instanceof Error ? caught.message : 'Could not create this draft. Please try again.');
  } finally { setBusy(false); }
}

function imageBusyMessage(imageStates: Record<string, ImageBusyState>): string {
  return Object.values(imageStates).includes('uploading') ? 'Wait for your image upload to finish before continuing.' : 'Finish or cancel your image crop before continuing.';
}

interface ChooseStepProps {
  titleRef: Ref<HTMLHeadingElement>; profession: TemplateProfession | 'all'; style: TemplateStyle | 'all'; choices: ReturnType<typeof filterTemplates>; templateId: TemplateId | null; blocked: boolean;
  onProfession: (value: TemplateProfession | 'all') => void; onStyle: (value: TemplateStyle | 'all') => void; onPick: (id: TemplateId) => void;
  onContinue: () => void; onBlank: () => void;
}

function ChooseStep({ titleRef, profession, style, choices, templateId, blocked, onProfession, onStyle, onPick, onContinue, onBlank }: Readonly<ChooseStepProps>): ReactElement {
  return <div className="studio-starter-shell">
    <div className="studio-starter-intro"><h1 ref={titleRef} tabIndex={-1}>Find your kind of page.</h1><p>Choose what you want your page to do. Its details can change with you.</p></div>
    <div className="studio-setup-filters"><Select label="Made for" value={profession} onChange={onProfession} options={[{ value: 'all', label: 'Every profession' }, ...TEMPLATE_PROFESSIONS.map(option => ({ value: option.id, label: option.label }))]} />
      <Select label="Visual style" value={style} onChange={onStyle} options={[{ value: 'all', label: 'Every style' }, ...TEMPLATE_STYLES.map(option => ({ value: option.id, label: option.label }))]} /></div>
    <div className="studio-starter-grid">{choices.map(choice => <button type="button" key={choice.id} disabled={blocked} className="studio-starter-card" aria-pressed={templateId === choice.id} onClick={() => onPick(choice.id)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="studio-template-thumbnail" src={choice.thumbnail} alt={`${choice.name} page design`} width={390} height={650} loading="lazy" />
      <span className="studio-starter-card-copy"><strong>{choice.name}</strong><span>{choice.purpose}</span></span>
      {templateId === choice.id && <span className="studio-starter-selected" aria-hidden><Check size={18} weight="bold" /></span>}
    </button>)}</div>
    {!choices.length && <p role="status">No templates match both filters. <button type="button" onClick={() => { onProfession('all'); onStyle('all'); }}>Clear filters</button></p>}
    <div className="studio-starter-actions studio-starter-actions-sticky"><button type="button" className="studio-primary" disabled={blocked} onClick={onContinue}>Make it yours</button><button type="button" disabled={blocked} onClick={onBlank}>Start with a blank page</button></div>
  </div>;
}

interface DetailsFieldsProps {
  profileId: string; savedUsername: string; displayName: string; username: string; avatarUrl: string; bio: string; disabled: boolean;
  onDisplayName: (value: string) => void; onUsername: (value: string) => void; onAvatar: (value: string) => void; onBio: (value: string) => void;
  onAvailability: (gate: { availability: HandleAvailability; validationError: string | null }) => void; onImageState: (key: string, state: ImageBusyState) => void;
}

function DetailsFields({ profileId, savedUsername, displayName, username, avatarUrl, bio, disabled, onDisplayName, onUsername, onAvatar, onBio, onAvailability, onImageState }: Readonly<DetailsFieldsProps>): ReactElement {
  return <>
    <Field label="Display name" value={displayName} maxLength={100} onChange={onDisplayName} required />
    <HandleField username={username} profileId={profileId} savedUsername={savedUsername} disabled={disabled} onChange={onUsername} onAvailabilityChange={onAvailability} />
    <details className="studio-setup-optional" open={invalidImage(avatarUrl) ? true : undefined}><summary>Add a photo & bio <span>Optional</span></summary><ImageUpload label="Profile photo" value={avatarUrl} onChange={onAvatar} crop operationKey={`${profileId}:identity:avatar`} onBusyChange={state => onImageState('avatar', state)} /><TextArea label="A little about you" value={bio} maxLength={500} onChange={onBio} /></details>
  </>;
}

interface EssentialsFieldsProps {
  definition: Definition; fields: TemplateSetupField[]; featuredImage: TemplateSetupField | undefined; optionalFields: TemplateSetupField[]; fieldErrors: FieldErrors;
  setup: SetupValues; scope: string; templateId: TemplateId | null; commerceEnabled: boolean;
  renderField: (item: TemplateSetupField) => ReactElement; onCover: (coverImageUrl: string) => void; onImageState: (key: string, state: ImageBusyState) => void;
}

function EssentialsFields({ definition, fields, featuredImage, optionalFields, fieldErrors, setup, scope, templateId, commerceEnabled, renderField, onCover, onImageState }: Readonly<EssentialsFieldsProps>): ReactElement {
  const shop = isShopTemplate(templateId);
  return <>
    {fields.filter(item => !item.optional && item.type !== 'image').map(renderField)}
    {definition?.coverImageField && <div><ImageUpload key={`${scope}:cover`} label={definition.coverImageField.label} value={setup.coverImageUrl || ''}
      onChange={onCover} crop cropAspect={definition.coverImageField.aspect}
      operationKey={`${scope}:cover`} onBusyChange={state => onImageState(`${scope}:cover`, state)} />
      <p className="studio-hint">{definition.coverImageField.hint || 'Optional. Add your own cover image, or finish without one.'}</p></div>}
    {featuredImage && renderField(featuredImage)}
    {optionalFields.length > 0 && <details className="studio-setup-optional" open={optionalFields.some(item => fieldErrors[item.key]) ? true : undefined}><summary>A few more details <span>Optional</span></summary>{optionalFields.map(renderField)}</details>}
    {shop && <p className="studio-hint">{commerceEnabled
      ? 'After saving, choose Product in Content to add your first item and its details.'
      : 'Product editing is not available on this server yet.'}</p>}
    {!fields.length && !shop && <p>You have a clean page to start from. Add your first link in Studio.</p>}
  </>;
}

interface ActionsProps {
  step: Step; blocked: boolean; saving: boolean; busy: boolean; detailsReady: boolean; shopUnavailable: boolean;
  onBack: () => void; onContinue: () => void; onFinish: () => void;
}

function PickerActions({ step, blocked, saving, busy, detailsReady, shopUnavailable, onBack, onContinue, onFinish }: Readonly<ActionsProps>): ReactElement {
  return <div className="studio-starter-actions">
    <button type="button" disabled={blocked} onClick={onBack}>{step === 'details' ? 'Change template' : 'Back'}</button>
    {step === 'details' ? <button type="button" className="studio-primary" disabled={blocked || !detailsReady || shopUnavailable} onClick={onContinue}>Continue to essentials</button>
      : <><button type="button" disabled={blocked || shopUnavailable} onClick={onFinish}>Finish later</button><button type="button" className="studio-primary" disabled={blocked || shopUnavailable} onClick={onFinish}>{busy || saving ? 'Saving your draft…' : 'Save draft & open Studio'}</button></>}
  </div>;
}

function PickerIntro({ step, templateName, titleRef }: Readonly<{ step: Step; templateName: string | undefined; titleRef: Ref<HTMLHeadingElement> }>): ReactElement {
  const details = step === 'details';
  return <div className="studio-starter-intro"><h1 ref={titleRef} tabIndex={-1}>{details ? 'Your page starts with you.' : 'Give it a first purpose.'}</h1><p>{templateName ? `${templateName} is your starting point. ` : ''}{details ? 'Add a name and address. Everything else can wait.' : 'Add the essentials for your page. Unfinished sections stay hidden until you set them up.'}</p></div>;
}

export function TemplatePicker({ profile, savedUsername, skipCards, initialTemplate, initialStyle, visualDesignSelection, saving, commerceEnabled = false, saveError, onSave, onApply, onStarterSaved }: Readonly<Props>): ReactElement {
  const initialProfile = useRef(profile);
  const title = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>(initialStepFor(skipCards, initialTemplate, visualDesignSelection));
  const [templateId, setTemplateId] = useState<TemplateId | null>(initialTemplateFor(skipCards, initialTemplate, visualDesignSelection));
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
  const shopUnavailable = isShopTemplate(templateId) && !commerceEnabled;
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

  const finish = (): Promise<void> => runFinish({ blocked, shopUnavailable, detailsReady, fieldErrors, setup, fields, values, displayName, username, bio, avatarUrl,
    sources: { templateId, visualDesignSelection, initialProfile: initialProfile.current, initialTemplate, initialStyle, commerceEnabled },
    setStep, setError, setBusy, onApply, onSave, onStarterSaved });

  const renderField = (item: TemplateSetupField): ReactElement => templateSetupField(item, { value: values[item.key] || '', error: fieldErrors[item.key],
    operationKey: `${scope}:${item.key}`, onBusyChange: state => imageState(`${scope}:${item.key}`, state),
    onChange: value => updateField(item.key, value) });

  if (step === 'choose') return <ChooseStep titleRef={title} profession={profession} style={style} choices={choices} templateId={templateId} blocked={blocked}
    onProfession={setProfession} onStyle={setStyle} onPick={id => { setTemplateId(id); setError(''); }}
    onContinue={() => setStep('details')} onBlank={() => { setTemplateId(null); setStep('details'); }} />;

  return <div className="studio-starter-stage" data-with-template={template ? '' : undefined}>
    {template && <StartTemplateCard template={template} />}
    <div className="studio-starter-shell studio-starter-details">
    <ol className="studio-setup-progress" aria-label="Page setup"><li aria-current={step === 'details' ? 'step' : undefined}>1. Your details</li><li aria-current={step === 'essentials' ? 'step' : undefined}>2. Essentials</li></ol>
    <PickerIntro step={step} templateName={template?.name} titleRef={title} />
    {shopUnavailable && <p className="studio-error" role="status">This shop design is not available on this server yet. Choose another template.</p>}
    <fieldset className="studio-starter-form" disabled={busy || saving}>
      {step === 'details'
        ? <DetailsFields profileId={profile.id} savedUsername={savedUsername} displayName={displayName} username={username} avatarUrl={avatarUrl} bio={bio} disabled={saving || busy}
          onDisplayName={setDisplayName} onUsername={setUsername} onAvatar={setAvatarUrl} onBio={setBio} onAvailability={setHandleGate} onImageState={imageState} />
        : <EssentialsFields definition={definition} fields={fields} featuredImage={featuredImage} optionalFields={optionalFields} fieldErrors={fieldErrors} setup={setup} scope={scope}
          templateId={templateId} commerceEnabled={commerceEnabled} renderField={renderField} onCover={coverImageUrl => updateSetup({ coverImageUrl })} onImageState={imageState} />}
    </fieldset>
    {imageBusy && <p className="studio-hint" role="status">{imageBusyMessage(imageStates)}</p>}
    {(saveError || error) && <p className="studio-error" role="alert">{error || saveError}</p>}
    <PickerActions step={step} blocked={blocked} saving={saving} busy={busy} detailsReady={detailsReady} shopUnavailable={shopUnavailable}
      onBack={() => setStep(step === 'details' ? 'choose' : 'details')} onContinue={() => { setError(''); setStep('essentials'); }} onFinish={() => void finish()} />
    <p className="studio-hint">This saves a private draft. Publish when you are ready.{step === 'essentials' && ' Finish later keeps everything you have entered; complete unfinished sections in Studio.'}</p>
    </div>
  </div>;
}
