import type { Presentation, ThemeConfig } from '../themeTypes';
import type { TemplateId } from './catalog';

export type TemplateCompositionId = `${TemplateId}:v2`;
export interface TemplateComposition {
  readonly id: TemplateCompositionId;
  readonly templateId: TemplateId;
  readonly presentation: Presentation;
}

export const COMPOSITIONS: readonly TemplateComposition[] = [
  { id: 'shelf:v2', templateId: 'shelf', presentation: 'commerce' },
  { id: 'ledger:v2', templateId: 'ledger', presentation: 'commerce' },
  { id: 'frame:v2', templateId: 'frame', presentation: 'portfolio' },
  { id: 'sound:v2', templateId: 'sound', presentation: 'media' },
  { id: 'journal:v2', templateId: 'journal', presentation: 'publication' },
  { id: 'table:v2', templateId: 'table', presentation: 'hospitality' },
  { id: 'persona:v2', templateId: 'persona', presentation: 'portrait' },
  { id: 'market:v2', templateId: 'market', presentation: 'commerce' },
  { id: 'gather:v2', templateId: 'gather', presentation: 'poster' },
  { id: 'resume:v2', templateId: 'resume', presentation: 'professional' },
  { id: 'canvas:v2', templateId: 'canvas', presentation: 'portfolio' },
  { id: 'learn:v2', templateId: 'learn', presentation: 'publication' },
  { id: 'index:v2', templateId: 'index', presentation: 'publication' },
  { id: 'press:v2', templateId: 'press', presentation: 'publication' },
  { id: 'motion:v2', templateId: 'motion', presentation: 'media' },
  { id: 'relay:v2', templateId: 'relay', presentation: 'media' },
  { id: 'corner:v2', templateId: 'corner', presentation: 'hospitality' },
  { id: 'launch:v2', templateId: 'launch', presentation: 'commerce' },
  { id: 'club:v2', templateId: 'club', presentation: 'poster' },
  { id: 'practice:v2', templateId: 'practice', presentation: 'professional' },
];

export function resolveComposition(value: unknown): TemplateComposition | undefined {
  return COMPOSITIONS.find(composition => composition.id === value);
}

export function hasUpdatedComposition(id: TemplateId): boolean {
  return COMPOSITIONS.some(composition => composition.templateId === id);
}

export function usesLegacyTemplate(theme: ThemeConfig): boolean {
  return !resolveComposition(theme.composition);
}
