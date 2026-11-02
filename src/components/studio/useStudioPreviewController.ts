'use client';

import { useEffect, useRef, useState } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { stageTemplate, type TemplateLayoutChoice } from '@/lib/studio/stageTemplate';
import { convertToTemplate, type ConversionChoice, type ConversionResult } from '@/lib/templates/conversion';
import type { ContentLayout } from '@/lib/themeTypes';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { PreviewEditRequest, PreviewEditTarget } from '@/lib/studio/previewEditing';
import { isBlankAppearance } from '@/lib/studio/appearanceScope';
import type { AppearanceEntry, EditorTab, PreviewMode, StudioView } from '@/lib/studio/studioTypes';

const VISUAL_DESIGN = 'visual-design';
type AppearanceTrial = { kind: 'template'; templateId: TemplateId } | { kind: 'visual-design'; revision: VisualDesignRevision; layout: ContentLayout }
  | { kind: 'conversion'; templateId: TemplateId; choice: ConversionChoice };

/** A template converted into editable sections, previewed with the creator's own content. Both choices are computed so the preview can explain each. */
export interface ConversionPreview { templateId: TemplateId; name: string; choice: ConversionChoice; results: Record<ConversionChoice, ConversionResult>; }

interface ControllerState {
  key: string; tab: EditorTab; entry: AppearanceEntry | null; view: StudioView; mode: PreviewMode;
  trial: AppearanceTrial | null; compareCurrent: boolean; editRequest: PreviewEditRequest | null; notice: string;
  selectedBlockId: string | null; selectedTarget?: PreviewEditTarget;
  layoutChoice: TemplateLayoutChoice; customLayoutActive: boolean;
}
interface Options {
  profile: CreatorProfile | null; scope: string | null; canEdit: boolean; saving: boolean; initialSettings: boolean; commerceEnabled?: boolean;
  applyAppearance: (next: AppearanceSnapshot) => void; endAppearanceEdit: () => void;
  applyTemplateTransaction?: (next: AppearanceSnapshot, choice: TemplateLayoutChoice) => void;
  /** Server capability for version 2 layouts (block styling). Conversions fall back to a layout without styling when it is off. */
  builderLayout?: boolean;
  /** Applies a converted profile as one combined content and theme history step. Returns false when it was not applied. */
  applyConversionTransaction?: (next: CreatorProfile) => boolean;
  loadVisualRestyle?: () => Promise<typeof import('@/lib/visualDesigns/restyle')>;
}
export interface StudioPreviewController {
  tab: EditorTab; entry: AppearanceEntry; mobileView: StudioView; previewMode: PreviewMode;
  tryingTemplateId: TemplateId | null; tryingVisualDesignRevision: VisualDesignRevision | null; tryingVisualDesignLayout: ContentLayout | null;
  visualDesignLoading: boolean; compareCurrent: boolean; editRequest: PreviewEditRequest | null;
  selectedBlockId: string | null; selectedTarget?: PreviewEditTarget; notice: string; previewProfile: CreatorProfile | null; trialActive: boolean;
  changeView: (view: StudioView, focus?: boolean) => void; resetPreview: () => void;
  tryTemplate: (id: TemplateId, source?: HTMLButtonElement) => void;
  tryVisualDesign: (revision: VisualDesignRevision, layout: ContentLayout, source?: HTMLButtonElement) => Promise<void>;
  cancelTrial: () => void; applyTrial: () => void; requestEdit: (target: PreviewEditTarget) => void;
  setMode: (mode: PreviewMode) => void; setEntry: (entry: AppearanceEntry) => void;
  setTab: (tab: EditorTab) => void; setCompareCurrent: (compareCurrent: boolean) => void;
  reportNotice: (notice: string) => void; selectBlock: (blockId: string | null) => void;
  layoutChoice: TemplateLayoutChoice; customLayoutActive: boolean; setLayoutChoice: (choice: TemplateLayoutChoice) => void;
  conversion: ConversionPreview | null;
  tryConversion: (id: TemplateId, source?: HTMLButtonElement) => void;
  setConversionChoice: (choice: ConversionChoice) => void;
}

type ConversionTrial = Extract<AppearanceTrial, { kind: 'conversion' }>;
type VisualRestyle = (revision: VisualDesignRevision, profile: CreatorProfile, layout: ContentLayout) => CreatorProfile;
type ConversionCapabilities = Parameters<typeof convertToTemplate>[3];

/** What the running trial, if any, is trying: each field is set only for its own kind of trial. */
function describeTrial(trial: AppearanceTrial | null): { templateId: TemplateId | null; conversion: ConversionTrial | null; visualRevision: VisualDesignRevision | null; visualLayout: ContentLayout | null } {
  return {
    templateId: trial?.kind === 'template' ? trial.templateId : null,
    conversion: trial?.kind === 'conversion' ? trial : null,
    visualRevision: trial?.kind === VISUAL_DESIGN ? trial.revision : null,
    visualLayout: trial?.kind === VISUAL_DESIGN ? trial.layout : null,
  };
}

function isShopTemplate(id: TemplateId | null): boolean { return id === 'market' || id === 'shelf' || id === 'ledger'; }

/** Templates and conversions are only found in Templates; otherwise the saved choice, and for a page with no styling yet the template gallery. */
function appearanceEntry(saved: AppearanceEntry | null, trialInTemplates: boolean, profile: CreatorProfile | null): AppearanceEntry {
  if (trialInTemplates) return 'templates';
  return saved ?? (!profile || isBlankAppearance(profile.themeConfig) ? 'templates' : 'styles');
}

/** Both conversion choices are computed so the preview can explain each. */
function conversionPreview(profile: CreatorProfile | null, trial: ConversionTrial | null, capabilities: ConversionCapabilities): ConversionPreview | null {
  if (!profile || !trial) return null;
  return { templateId: trial.templateId, name: getTemplateMetadata(trial.templateId)?.name ?? 'Template', choice: trial.choice,
    results: { use: convertToTemplate(profile, trial.templateId, 'use', capabilities), keep: convertToTemplate(profile, trial.templateId, 'keep', capabilities) } };
}

/** The profile the preview shows: the creator's own, restyled by the running trial when there is one. */
function stagedProfile(profile: CreatorProfile | null, conversion: ConversionPreview | null, trial: AppearanceTrial | null, layoutChoice: TemplateLayoutChoice, visualRestyle: VisualRestyle | null): CreatorProfile | null {
  if (conversion) {
    const converted = conversion.results[conversion.choice];
    return converted.ok ? converted.profile : profile;
  }
  if (!profile) return profile;
  if (trial?.kind === 'template') return stageTemplate(profile, trial.templateId, layoutChoice);
  if (trial?.kind === VISUAL_DESIGN) return visualRestyle?.(trial.revision, profile, trial.layout) ?? profile;
  return profile;
}

function trialName(trial: Exclude<AppearanceTrial, ConversionTrial>): string {
  return trial.kind === 'template' ? getTemplateMetadata(trial.templateId)?.name ?? 'Template' : trial.revision.split(':')[0];
}

function canceledNotice(trial: AppearanceTrial): string {
  if (trial.kind === 'template') return 'Template preview canceled. Your content edits are kept.';
  return trial.kind === 'conversion' ? 'Conversion preview canceled. Your page is unchanged.' : 'Preview canceled. Your content edits are kept.';
}

/** The button that started a trial, or the card it came from if that button is gone, so focus returns somewhere sensible. */
function trialSource(trial: AppearanceTrial, trigger: HTMLButtonElement | null): HTMLButtonElement | null {
  if (trigger?.isConnected) return trigger;
  if (trial.kind === 'template') return document.querySelector<HTMLButtonElement>(`[data-template-id="${trial.templateId}"]`);
  return trial.kind === 'conversion' ? document.querySelector<HTMLButtonElement>(`[data-convert-template-id="${trial.templateId}"]`) : null;
}

function initialController(key: string, initialSettings: boolean): ControllerState {
  return { key, tab: initialSettings ? 'Settings' : 'Content', entry: null, view: 'edit', mode: 'edit', trial: null, compareCurrent: false, editRequest: null, notice: '', selectedBlockId: null, layoutChoice: 'template', customLayoutActive: false };
}
/** True wherever the bottom dock shows (studio-workspace.css, max-width 1099px), so the dock buttons and the view switching share one breakpoint. */
export const DOCK_MEDIA = '(max-width: 1099px)';
function controllerKey(profile: CreatorProfile | null, scope: string | null, canEdit: boolean): string { return `${profile?.id ?? ''}/${scope ?? ''}/${canEdit}`; }
function mobileScreen(): boolean { return window.matchMedia(DOCK_MEDIA).matches; }
/** A new section starts at its top, under the sticky bars, instead of inheriting the scroll position of the one it replaced (the Settings tab opened mid-card). */
function scrollEditorToTop(): void {
  window.requestAnimationFrame(() => {
    const column = document.querySelector<HTMLElement>('.studio-edit-column');
    if (column) column.scrollTop = 0;
    window.scrollTo({ top: 0 });
  });
}
function focusPreview(): void { document.getElementById('studio-preview-title')?.focus({ preventScroll: true }); }
function invalidateVisualLoadRequest(request: { current: number }): void { request.current++; }

export function useStudioPreviewController({ profile, scope, canEdit, saving, initialSettings, applyAppearance, endAppearanceEdit, applyTemplateTransaction, commerceEnabled = true, builderLayout = false, applyConversionTransaction, loadVisualRestyle = () => import('@/lib/visualDesigns/restyle') }: Options): StudioPreviewController {
  const key = controllerKey(profile, scope, canEdit);
  const [state, setState] = useState<ControllerState>(() => initialController(key, initialSettings));
  const positions = useRef({ edit: 0, preview: 0 });
  const requestNumber = useRef(0);
  const visualLoadRequest = useRef(0);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const live = useRef({ key, profile });
  const contextRef = useRef({ key, profileId: profile?.id ?? null, canEdit, saving });
  const [visualRestyle, setVisualRestyle] = useState<VisualRestyle | null>(null);
  useEffect(() => { live.current = { key, profile }; contextRef.current = { key, profileId: profile?.id ?? null, canEdit, saving }; }, [key, profile, canEdit, saving]);
  useEffect(() => {
    invalidateVisualLoadRequest(requestNumber);
    invalidateVisualLoadRequest(visualLoadRequest);
    positions.current = { edit: 0, preview: 0 };
    trigger.current = null;
    return () => {
      invalidateVisualLoadRequest(requestNumber);
      invalidateVisualLoadRequest(visualLoadRequest);
    };
  }, [key]);
  if (state.key !== key) setState(initialController(key, initialSettings));
  const current = state.key === key ? state : initialController(key, initialSettings);
  const { templateId, conversion: conversionTrial, visualRevision: tryingVisualDesignRevision, visualLayout: tryingVisualDesignLayout } = describeTrial(current.trial);
  const conversionCapabilities = { layoutWrites: commerceEnabled, builderLayout };
  const shopTrial = isShopTemplate(templateId);
  const layoutChoice = commerceEnabled && !shopTrial ? current.layoutChoice : 'keep';
  const entry = appearanceEntry(current.entry, Boolean(templateId || conversionTrial), profile);
  const patch = (next: Partial<ControllerState>): void => setState(previous => previous.key === key ? { ...previous, ...next } : previous);

  /** `restore` false is for a jump to one control (a preview click): the page starts at the top and the control reveals itself, instead of the old scroll position hiding it. */
  const changeView = (view: StudioView, focus = true, restore = true): void => {
    if (!mobileScreen() || view === current.view) return;
    positions.current[current.view] = window.scrollY;
    if (!restore) window.scrollTo({ top: 0 });
    patch({ view });
    window.requestAnimationFrame(() => {
      if (restore) window.scrollTo({ top: positions.current[view] });
      if (focus && view === 'preview') focusPreview();
      if (focus && view === 'edit') document.getElementById('studio-editor-title')?.focus({ preventScroll: true });
    });
  };
  const resetPreview = (): void => {
    requestNumber.current++; visualLoadRequest.current++; endAppearanceEdit();
    patch({ trial: null, compareCurrent: false, editRequest: null, mode: 'edit', notice: '', selectedBlockId: null, selectedTarget: undefined, layoutChoice: 'template', customLayoutActive: false });
    trigger.current = null;
  };
  const tryTemplate = (id: TemplateId, source?: HTMLButtonElement): void => {
    if (!profile || live.current.key !== key || !canEdit || saving || !getTemplateMetadata(id)) return;
    if (!commerceEnabled && (id === 'shelf' || id === 'ledger')) { patch({ notice: 'This shop design is not available on this server yet.' }); return; }
    requestNumber.current++; visualLoadRequest.current++; endAppearanceEdit(); trigger.current = source ?? null;
    patch({ trial: { kind: 'template', templateId: id }, compareCurrent: false, mode: 'edit', notice: '',
      layoutChoice: templateId ? current.layoutChoice : 'template',
      customLayoutActive: templateId ? current.customLayoutActive : Boolean(profile.pageLayout?.enabled) });
    changeView('preview');
  };
  const tryConversion = (id: TemplateId, source?: HTMLButtonElement): void => {
    if (!profile || live.current.key !== key || !canEdit || saving || !getTemplateMetadata(id)) return;
    // Keeping the creator's own layout is the gentler default whenever it is possible.
    const choice: ConversionChoice = convertToTemplate(profile, id, 'keep', conversionCapabilities).ok ? 'keep' : 'use';
    const first = convertToTemplate(profile, id, choice, conversionCapabilities);
    if (!first.ok) { patch({ notice: first.reason }); return; }
    requestNumber.current++; visualLoadRequest.current++; endAppearanceEdit(); trigger.current = source ?? null;
    patch({ trial: { kind: 'conversion', templateId: id, choice }, compareCurrent: false, mode: 'edit', notice: '' });
    changeView('preview');
  };
  const tryVisualDesign = async (revision: VisualDesignRevision, layout: ContentLayout, source?: HTMLButtonElement): Promise<void> => {
    if (!profile || !canEdit || saving) return;
    const request = ++visualLoadRequest.current;
    const trialKey = key;
    const trialProfileId = profile.id;
    endAppearanceEdit(); trigger.current = source ?? null;
    patch({ trial: { kind: VISUAL_DESIGN, revision, layout }, compareCurrent: false, mode: 'edit', notice: '' });
    changeView('preview');
    try {
      const designRestyleModule = await loadVisualRestyle();
      const context = contextRef.current;
      if (request !== visualLoadRequest.current || context.key !== trialKey || context.profileId !== trialProfileId || !context.canEdit || context.saving) return;
      setVisualRestyle(() => designRestyleModule.restyleWithVisualDesign);
    } catch {
      if (request !== visualLoadRequest.current) return;
      patch({ trial: null, compareCurrent: false, notice: 'This style could not load. Try it again or return to your current appearance.' });
      changeView('edit', false);
    }
  };
  const cancelTrial = (): void => {
    const trial = current.trial;
    if (!trial) return;
    visualLoadRequest.current++;
    patch({ trial: null, compareCurrent: false, tab: 'Appearance', entry: 'templates', layoutChoice: 'template', customLayoutActive: false, notice: canceledNotice(trial) });
    changeView('edit', false);
    window.requestAnimationFrame(() => { trialSource(trial, trigger.current)?.focus(); });
  };
  const applyConversion = (latest: CreatorProfile, trial: ConversionTrial): void => {
    const result = convertToTemplate(latest, trial.templateId, trial.choice, conversionCapabilities);
    if (!result.ok) { patch({ notice: result.reason }); return; }
    visualLoadRequest.current++; endAppearanceEdit();
    if (!applyConversionTransaction?.(result.profile)) { patch({ notice: 'The conversion could not be applied. Your page is unchanged.' }); return; }
    const { exact, approximated, missing } = result.fidelity;
    patch({ trial: null, compareCurrent: false, entry: 'styles', notice: `${result.name} layout applied (${exact} exact, ${approximated} approximated, ${missing} missing). Undo is available.` });
    window.requestAnimationFrame(focusPreview);
  };
  const applyTrial = (): void => {
    const latest = live.current.profile;
    const trial = current.trial;
    if (!latest || live.current.key !== key || !trial || !canEdit || saving) return;
    if (trial.kind === 'conversion') { applyConversion(latest, trial); return; }
    const next = trial.kind === 'template' ? stageTemplate(latest, trial.templateId, layoutChoice) : visualRestyle?.(trial.revision, latest, trial.layout);
    if (!next) return;
    visualLoadRequest.current++; endAppearanceEdit();
    const appearance = { archetypeId: next.archetypeId, themeConfig: { ...next.themeConfig, reduceEffects: latest.themeConfig.reduceEffects } };
    if (trial.kind === 'template' && applyTemplateTransaction) applyTemplateTransaction(appearance, layoutChoice);
    else applyAppearance(appearance);
    patch({ trial: null, compareCurrent: false, entry: 'styles', layoutChoice: 'template', customLayoutActive: false, notice: `${trialName(trial)} applied. Undo is available.` });
    window.requestAnimationFrame(focusPreview);
  };
  const requestEdit = (target: PreviewEditTarget): void => {
    if (!profile || live.current.key !== key || !canEdit || saving) return;
    if (target.kind === 'cover' && current.trial) { patch({ notice: 'Apply or cancel this preview before changing its cover.' }); return; }
    const request: PreviewEditRequest = { profileId: profile.id, requestId: ++requestNumber.current, target };
    const missingSection = target.kind === 'section' && !profile.pageLayout?.sections.some(section => section.id === target.sectionId);
    patch({ tab: target.kind === 'cover' ? 'Appearance' : 'Content', entry: target.kind === 'cover' ? 'styles' : entry, editRequest: request, selectedTarget: target, selectedBlockId: target.kind === 'block' ? target.blockId : current.selectedBlockId,
      notice: missingSection ? 'That section is no longer on this page. You can choose another section below.' : '' });
    changeView('edit', false, false);
  };
  const setMode = (mode: PreviewMode): void => { if (mode === 'test' && current.trial) { return; } patch({ mode }); };
  const setEntry = (next: AppearanceEntry): void => { endAppearanceEdit(); if (current.trial && next !== 'templates') { return; } patch({ entry: next }); };
  const conversion = conversionPreview(profile, conversionTrial, conversionCapabilities);
  const staged = stagedProfile(profile, conversion, current.trial, layoutChoice, visualRestyle);
  const visualDesignLoading = tryingVisualDesignRevision !== null && visualRestyle === null;

  return {
    tab: current.tab, entry, mobileView: current.view, previewMode: current.mode,
    tryingTemplateId: templateId, tryingVisualDesignRevision, tryingVisualDesignLayout, visualDesignLoading, compareCurrent: current.compareCurrent,
    layoutChoice, customLayoutActive: current.customLayoutActive,
    setLayoutChoice: (choice: TemplateLayoutChoice): void => { if (commerceEnabled && !shopTrial && templateId && current.customLayoutActive && canEdit && !saving) patch({ layoutChoice: choice }); },
    editRequest: current.editRequest, selectedBlockId: current.selectedBlockId, selectedTarget: current.selectedTarget, notice: current.notice, previewProfile: current.compareCurrent ? profile : staged,
    conversion, tryConversion, setConversionChoice: (choice: ConversionChoice): void => { if (conversionTrial && canEdit && !saving) patch({ trial: { ...conversionTrial, choice } }); },
    trialActive: Boolean(current.trial), changeView, resetPreview, tryTemplate, tryVisualDesign, cancelTrial, applyTrial, requestEdit,
    setMode, setEntry, setTab: (tab: EditorTab): void => {
      endAppearanceEdit();
      if (tab !== current.tab) { positions.current.edit = 0; scrollEditorToTop(); }
      patch({ tab });
    },
    setCompareCurrent: (compareCurrent: boolean): void => patch({ compareCurrent }),
    reportNotice: (notice: string): void => patch({ notice }),
    selectBlock: (selectedBlockId: string | null): void => patch({ selectedBlockId, selectedTarget: selectedBlockId ? { kind: 'block', blockId: selectedBlockId } : undefined }),
  };
}
