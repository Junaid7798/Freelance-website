import type { Presentation, ThemeConfig } from '../themeTypes';
import type { TemplateId } from './catalog';

export type TemplateCompositionId = `${TemplateId}:v2`;
export interface TemplateComposition {
  readonly id: TemplateCompositionId;
  readonly templateId: TemplateId;
  readonly presentation: Presentation;
}

export const COMPOSITIONS: readonly TemplateComposition[] = [
  { id: 'frame:v2', templateId: 'frame', presentation: 'portfolio' },
  { id: 'sound:v2', templateId: 'sound', presentation: 'media' },
  { id: 'journal:v2', templateId: 'journal', presentation: 'publication' },
  { id: 'table:v2', templateId: 'table', presentation: 'hospitality' },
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
