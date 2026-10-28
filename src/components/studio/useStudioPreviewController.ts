'use client';

import { useEffect, useRef, useState } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { stageTemplate, type TemplateLayoutChoice } from '@/lib/studio/stageTemplate';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { PreviewEditRequest, PreviewEditTarget } from '@/lib/studio/previewEditing';
import { isBlankAppearance } from '@/lib/studio/appearanceScope';
import type { AppearanceEntry, EditorTab, PreviewMode, StudioView } from '@/lib/studio/studioTypes';

interface ControllerState {
  key: string; tab: EditorTab; entry: AppearanceEntry | null; view: StudioView; mode: PreviewMode;
  templateId: TemplateId | null; compareCurrent: boolean; editRequest: PreviewEditRequest | null; notice: string; selectedBlockId: string | null; selectedTarget?: PreviewEditTarget;
  layoutChoice: TemplateLayoutChoice; customLayoutActive: boolean;
}
interface Options {
  profile: CreatorProfile | null; scope: string | null; canEdit: boolean; saving: boolean; initialSettings: boolean; commerceEnabled?: boolean;
  applyAppearance: (next: AppearanceSnapshot) => void; endAppearanceEdit: () => void;
  applyTemplateTransaction?: (next: AppearanceSnapshot, choice: TemplateLayoutChoice) => void;
}
export interface StudioPreviewController {
  tab: EditorTab; entry: AppearanceEntry; mobileView: StudioView; previewMode: PreviewMode;
  tryingTemplateId: TemplateId | null; compareCurrent: boolean; editRequest: PreviewEditRequest | null;
  selectedBlockId: string | null; selectedTarget?: PreviewEditTarget; notice: string; previewProfile: CreatorProfile | null; trialActive: boolean;
  changeView: (view: StudioView, focus?: boolean) => void; resetPreview: () => void;
  tryTemplate: (id: TemplateId, source?: HTMLButtonElement) => void; cancelTrial: () => void;
  applyTrial: () => void; requestEdit: (target: PreviewEditTarget) => void;
  setMode: (mode: PreviewMode) => void; setEntry: (entry: AppearanceEntry) => void;
  setTab: (tab: EditorTab) => void; setCompareCurrent: (compareCurrent: boolean) => void;
  reportNotice: (notice: string) => void; selectBlock: (blockId: string | null) => void;
  layoutChoice: TemplateLayoutChoice; customLayoutActive: boolean; setLayoutChoice: (choice: TemplateLayoutChoice) => void;
}

function initialController(key: string, initialSettings: boolean): ControllerState {
  return { key, tab: initialSettings ? 'Settings' : 'Content', entry: null, view: 'edit', mode: 'edit', templateId: null, compareCurrent: false, editRequest: null, notice: '', selectedBlockId: null, layoutChoice: 'template', customLayoutActive: false };
}
function mobileScreen(): boolean { return window.matchMedia('(max-width: 1023px)').matches; }
function focusPreview(): void { document.getElementById('studio-preview-title')?.focus({ preventScroll: true }); }

export function useStudioPreviewController({ profile, scope, canEdit, saving, initialSettings, applyAppearance, endAppearanceEdit, applyTemplateTransaction, commerceEnabled = true }: Options): StudioPreviewController {
  const key = `${profile?.id ?? ''}/${scope ?? ''}/${canEdit}`;
  const [state, setState] = useState<ControllerState>(() => initialController(key, initialSettings));
  const positions = useRef({ edit: 0, preview: 0 });
  const requestNumber = useRef(0);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const live = useRef({ key, profile });
  useEffect(() => { live.current = { key, profile }; }, [key, profile]);
  useEffect(() => { positions.current = { edit: 0, preview: 0 }; trigger.current = null; }, [key]);
  if (state.key !== key) setState(initialController(key, initialSettings));
  const current = state.key === key ? state : initialController(key, initialSettings);
  const layoutChoice = commerceEnabled ? current.layoutChoice : 'keep';
  // Brand-new pages open on the template gallery; pages that already have a design open on Styles.
  const entry: AppearanceEntry = current.templateId ? 'templates' : current.entry ?? (!profile || isBlankAppearance(profile.themeConfig) ? 'templates' : 'styles');
  const patch = (next: Partial<ControllerState>): void => setState(previous => previous.key === key ? { ...previous, ...next } : previous);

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
    endAppearanceEdit();
    patch({ templateId: null, compareCurrent: false, editRequest: null, mode: 'edit', notice: '', selectedBlockId: null, selectedTarget: undefined, layoutChoice: 'template', customLayoutActive: false });
    trigger.current = null;
  };
  const tryTemplate = (id: TemplateId, source?: HTMLButtonElement): void => {
    if (!profile || live.current.key !== key || !canEdit || saving || !getTemplateMetadata(id)) return;
    endAppearanceEdit();
    trigger.current = source ?? null;
    patch({ templateId: id, compareCurrent: false, mode: 'edit', notice: '',
      layoutChoice: current.templateId ? current.layoutChoice : 'template',
      customLayoutActive: current.templateId ? current.customLayoutActive : Boolean(profile.pageLayout?.enabled) });
    changeView('preview');
  };
  const cancelTrial = (): void => {
    const id = current.templateId;
    patch({ templateId: null, compareCurrent: false, tab: 'Appearance', entry: 'templates', layoutChoice: 'template', customLayoutActive: false, notice: 'Template preview canceled. Your content edits are kept.' });
    changeView('edit', false);
    window.requestAnimationFrame(() => {
      const source = trigger.current?.isConnected ? trigger.current : document.querySelector<HTMLButtonElement>(`[data-template-id="${id}"]`);
      source?.focus();
    });
  };
  const applyTrial = (): void => {
    const latest = live.current.profile;
    if (!latest || live.current.key !== key || !current.templateId || !canEdit || saving) return;
    const next = stageTemplate(latest, current.templateId, layoutChoice);
    endAppearanceEdit();
    const appearance = { archetypeId: next.archetypeId, themeConfig: next.themeConfig };
    if (applyTemplateTransaction) applyTemplateTransaction(appearance, layoutChoice);
    else applyAppearance(appearance);
    patch({ templateId: null, compareCurrent: false, entry: 'styles', layoutChoice: 'template', customLayoutActive: false, notice: `${getTemplateMetadata(current.templateId)?.name} applied. Undo is available.` });
    window.requestAnimationFrame(focusPreview);
  };
  const requestEdit = (target: PreviewEditTarget): void => {
    if (!profile || live.current.key !== key || !canEdit || saving) return;
    if (target.kind === 'cover' && current.templateId) {
      patch({ notice: 'Apply or cancel this template preview before changing its cover.' });
      return;
    }
    const request: PreviewEditRequest = { profileId: profile.id, requestId: ++requestNumber.current, target };
    const missingSection = target.kind === 'section' && !profile.pageLayout?.sections.some(section => section.id === target.sectionId);
    patch({ tab: target.kind === 'cover' ? 'Appearance' : 'Content', entry: target.kind === 'cover' ? 'styles' : entry, editRequest: request, selectedTarget: target, selectedBlockId: target.kind === 'block' ? target.blockId : current.selectedBlockId,
      notice: missingSection ? 'That section is no longer on this page. You can choose another section below.' : '' });
    changeView('edit', false);
  };
  const setMode = (mode: PreviewMode): void => {
    if (mode === 'test' && current.templateId) return;
    patch({ mode });
  };
  const setEntry = (next: AppearanceEntry): void => {
    endAppearanceEdit();
    if (current.templateId && next !== 'templates') return;
    patch({ entry: next });
  };
  const staged = profile && current.templateId ? stageTemplate(profile, current.templateId, layoutChoice) : profile;

  return {
    tab: current.tab, entry, mobileView: current.view, previewMode: current.mode,
    tryingTemplateId: current.templateId, compareCurrent: current.compareCurrent,
    layoutChoice, customLayoutActive: current.customLayoutActive,
    setLayoutChoice: (layoutChoice: TemplateLayoutChoice): void => { if (commerceEnabled && current.templateId && current.customLayoutActive && canEdit && !saving) patch({ layoutChoice }); },
    editRequest: current.editRequest, selectedBlockId: current.selectedBlockId, selectedTarget: current.selectedTarget, notice: current.notice, previewProfile: current.compareCurrent ? profile : staged,
    trialActive: Boolean(current.templateId), changeView, resetPreview, tryTemplate, cancelTrial, applyTrial, requestEdit,
    setMode, setEntry, setTab: (tab: EditorTab): void => { endAppearanceEdit(); patch({ tab }); },
    setCompareCurrent: (compareCurrent: boolean): void => patch({ compareCurrent }),
    reportNotice: (notice: string): void => patch({ notice }),
    selectBlock: (selectedBlockId: string | null): void => patch({ selectedBlockId, selectedTarget: selectedBlockId ? { kind: 'block', blockId: selectedBlockId } : undefined }),
  };
}
