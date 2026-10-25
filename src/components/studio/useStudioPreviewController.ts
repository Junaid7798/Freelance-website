'use client';

import { useEffect, useRef, useState } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { restyleWithTemplate } from '@/lib/templates/model';
import type { ContentLayout } from '@/lib/themeTypes';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { PreviewEditRequest, PreviewEditTarget } from '@/lib/studio/previewEditing';
import type { AppearanceEntry, EditorTab, PreviewMode, StudioView } from '@/lib/studio/studioTypes';

type AppearanceTrial = { kind: 'template'; templateId: TemplateId } | { kind: 'visual-design'; revision: VisualDesignRevision; layout: ContentLayout };
interface ControllerState {
  key: string; tab: EditorTab; entry: AppearanceEntry; view: StudioView; mode: PreviewMode;
  trial: AppearanceTrial | null; compareCurrent: boolean; editRequest: PreviewEditRequest | null;
  notice: string; selectedBlockId: string | null; selectedTarget?: PreviewEditTarget;
}
interface Options {
  profile: CreatorProfile | null; scope: string | null; canEdit: boolean; saving: boolean; initialSettings: boolean;
  applyAppearance: (next: AppearanceSnapshot) => void; endAppearanceEdit: () => void;
  loadVisualRestyle?: () => Promise<typeof import('@/lib/visualDesigns/restyle')>;
}
export interface StudioPreviewController {
  tab: EditorTab; entry: AppearanceEntry; mobileView: StudioView; previewMode: PreviewMode;
  tryingTemplateId: TemplateId | null; tryingVisualDesignRevision: VisualDesignRevision | null; tryingVisualDesignLayout: ContentLayout | null; compareCurrent: boolean; editRequest: PreviewEditRequest | null;
  visualDesignLoading: boolean;
  selectedBlockId: string | null; selectedTarget?: PreviewEditTarget; notice: string; previewProfile: CreatorProfile | null; trialActive: boolean;
  changeView: (view: StudioView, focus?: boolean) => void; resetPreview: () => void;
  tryTemplate: (id: TemplateId, source?: HTMLButtonElement) => void;
  tryVisualDesign: (revision: VisualDesignRevision, layout: ContentLayout, source?: HTMLButtonElement) => Promise<void>;
  cancelTrial: () => void; applyTrial: () => void; requestEdit: (target: PreviewEditTarget) => void;
  setMode: (mode: PreviewMode) => void; setEntry: (entry: AppearanceEntry) => void;
  setTab: (tab: EditorTab) => void; setCompareCurrent: (compareCurrent: boolean) => void;
  reportNotice: (notice: string) => void; selectBlock: (blockId: string | null) => void;
}

function initialController(key: string, initialSettings: boolean): ControllerState {
  return { key, tab: initialSettings ? 'Settings' : 'Content', entry: 'templates', view: 'edit', mode: 'edit', trial: null, compareCurrent: false, editRequest: null, notice: '', selectedBlockId: null };
}
function mobileScreen(): boolean { return window.matchMedia('(max-width: 1023px)').matches; }
function focusPreview(): void { document.getElementById('studio-preview-title')?.focus({ preventScroll: true }); }
function invalidateVisualLoadRequest(request: { current: number }): void { request.current++; }
function restyleTemplate(profile: CreatorProfile, templateId: TemplateId): CreatorProfile {
  const next = restyleWithTemplate(templateId, profile);
  return { ...next, themeConfig: { ...next.themeConfig, reduceEffects: profile.themeConfig.reduceEffects } };
}

export function useStudioPreviewController({ profile, scope, canEdit, saving, initialSettings, applyAppearance, endAppearanceEdit, loadVisualRestyle = () => import('@/lib/visualDesigns/restyle') }: Options): StudioPreviewController {
  const key = `${profile?.id ?? ''}/${scope ?? ''}/${canEdit}`;
  const [state, setState] = useState<ControllerState>(() => initialController(key, initialSettings));
  const positions = useRef({ edit: 0, preview: 0 });
  const requestNumber = useRef(0);
  const visualLoadRequest = useRef(0);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [visualRestyle, setVisualRestyle] = useState<((revision: VisualDesignRevision, profile: CreatorProfile, layout: ContentLayout) => CreatorProfile) | null>(null);
  const contextRef = useRef({ key, profileId: profile?.id ?? null, canEdit, saving });
  useEffect(() => {
    requestNumber.current++; visualLoadRequest.current++; positions.current = { edit: 0, preview: 0 }; trigger.current = null;
    contextRef.current = { key, profileId: profile?.id ?? null, canEdit, saving };
    const requests = requestNumber;
    return () => { requests.current++; invalidateVisualLoadRequest(visualLoadRequest); };
  }, [key, profile?.id, canEdit, saving, visualLoadRequest]);
  if (state.key !== key) setState(initialController(key, initialSettings));
  const current = state.key === key ? state : initialController(key, initialSettings);
  const patch = (next: Partial<ControllerState>): void => setState(previous => ({ ...previous, ...next }));

  const changeView = (view: StudioView, focus = true): void => {
    if (!mobileScreen() || view === current.view) return;
    positions.current[current.view] = window.scrollY;
    patch({ view });
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: positions.current[view] });
      if (focus && view === 'preview') focusPreview();
      if (focus && view === 'edit') document.getElementById('studio-editor-title')?.focus({ preventScroll: true });
    });
  };
  const resetPreview = (): void => {
    requestNumber.current++; visualLoadRequest.current++; endAppearanceEdit();
    patch({ trial: null, compareCurrent: false, editRequest: null, mode: 'edit', notice: '', selectedBlockId: null, selectedTarget: undefined });
    trigger.current = null;
  };
  const tryTemplate = (id: TemplateId, source?: HTMLButtonElement): void => {
    if (!profile || !canEdit || saving || !getTemplateMetadata(id)) return;
    requestNumber.current++; visualLoadRequest.current++; endAppearanceEdit(); trigger.current = source ?? null;
    patch({ trial: { kind: 'template', templateId: id }, compareCurrent: false, mode: 'edit', notice: '' });
    changeView('preview');
  };
  const tryVisualDesign = async (revision: VisualDesignRevision, layout: ContentLayout, source?: HTMLButtonElement): Promise<void> => {
    if (!profile || !canEdit || saving) return;
    const request = ++visualLoadRequest.current;
    const trialKey = key;
    const trialProfileId = profile.id;
    endAppearanceEdit(); trigger.current = source ?? null;
    patch({ trial: { kind: 'visual-design', revision, layout }, compareCurrent: false, mode: 'edit', notice: '' });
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
    patch({ trial: null, compareCurrent: false, tab: 'Appearance', entry: 'templates', notice: 'Preview canceled. Your content edits are kept.' });
    changeView('edit', false);
    window.requestAnimationFrame(() => {
      const source = trigger.current?.isConnected ? trigger.current : trial.kind === 'template' ? document.querySelector<HTMLButtonElement>(`[data-template-id="${trial.templateId}"]`) : null;
      source?.focus();
    });
  };
  const applyTrial = (): void => {
    const trial = current.trial;
    if (!profile || !trial || !canEdit || saving) return;
    const next = trial.kind === 'template'
      ? restyleTemplate(profile, trial.templateId)
      : visualRestyle?.(trial.revision, profile, trial.layout);
    if (!next) return;
    visualLoadRequest.current++;
    endAppearanceEdit();
    applyAppearance({ archetypeId: next.archetypeId, themeConfig: { ...next.themeConfig, reduceEffects: profile.themeConfig.reduceEffects } });
    const name = trial.kind === 'template' ? getTemplateMetadata(trial.templateId)?.name ?? 'Template' : trial.revision.split(':')[0];
    patch({ trial: null, compareCurrent: false, notice: `${name} applied. Undo is available.` });
    window.requestAnimationFrame(focusPreview);
  };
  const requestEdit = (target: PreviewEditTarget): void => {
    if (!profile || !canEdit || saving) return;
    if (target.kind === 'cover' && current.trial) { patch({ notice: 'Apply or cancel this preview before changing its cover.' }); return; }
    const request: PreviewEditRequest = { profileId: profile.id, requestId: ++requestNumber.current, target };
    patch({ tab: target.kind === 'cover' ? 'Appearance' : 'Content', entry: target.kind === 'cover' ? 'more-options' : current.entry, editRequest: request, selectedTarget: target, selectedBlockId: target.kind === 'block' ? target.blockId : current.selectedBlockId, notice: '' });
    changeView('edit', false);
  };
  const setMode = (mode: PreviewMode): void => { if (mode === 'test' && current.trial) return; patch({ mode }); };
  const setEntry = (entry: AppearanceEntry): void => { endAppearanceEdit(); if (current.trial && entry !== 'templates') return; patch({ entry }); };
  const staged = profile && current.trial?.kind === 'template' ? restyleTemplate(profile, current.trial.templateId)
      : profile && current.trial?.kind === 'visual-design' ? visualRestyle?.(current.trial.revision, profile, current.trial.layout) ?? profile : profile;
  const tryingTemplateId = current.trial?.kind === 'template' ? current.trial.templateId : null;
  const tryingVisualDesignRevision = current.trial?.kind === 'visual-design' ? current.trial.revision : null;
  const tryingVisualDesignLayout = current.trial?.kind === 'visual-design' ? current.trial.layout : null;
  const visualDesignLoading = current.trial?.kind === 'visual-design' && visualRestyle === null;

  return {
    tab: current.tab, entry: current.entry, mobileView: current.view, previewMode: current.mode,
    tryingTemplateId, tryingVisualDesignRevision, tryingVisualDesignLayout, visualDesignLoading, compareCurrent: current.compareCurrent,
    editRequest: current.editRequest, selectedBlockId: current.selectedBlockId, selectedTarget: current.selectedTarget, notice: current.notice, previewProfile: current.compareCurrent ? profile : staged,
    trialActive: Boolean(current.trial), changeView, resetPreview, tryTemplate, tryVisualDesign, cancelTrial, applyTrial, requestEdit,
    setMode, setEntry, setTab: (tab: EditorTab): void => { endAppearanceEdit(); patch({ tab }); },
    setCompareCurrent: (compareCurrent: boolean): void => patch({ compareCurrent }),
    reportNotice: (notice: string): void => patch({ notice }),
    selectBlock: (selectedBlockId: string | null): void => patch({ selectedBlockId, selectedTarget: selectedBlockId ? { kind: 'block', blockId: selectedBlockId } : undefined }),
  };
}
