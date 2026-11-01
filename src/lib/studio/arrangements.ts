import type { ThemeConfig } from '../types';
import type { ContentLayout } from '../themeTypes';
import type { TemplateId } from '../templates/catalog';
import { getTemplateDefinition } from '../templates/model';
import { resolveComposition } from '../templates/composition';
import { currentTemplate } from './quickStyle';

export interface ArrangementOption {
  value: ContentLayout;
  label: string;
  description: string;
  /** True for the template's own arrangement. */
  designed: boolean;
}

const ALL: readonly ContentLayout[] = ['stack', 'grid', 'editorial', 'directory', 'agenda'];

export const NAMES: Record<ContentLayout, { name: string; description: string }> = {
  stack: { name: 'Single column', description: 'One item after another, in a single column.' },
  grid: { name: 'Two columns', description: 'Pictures sit side by side. Needs a wide screen to show.' },
  editorial: { name: 'Magazine', description: 'Fine rules between items and a larger first item.' },
  directory: { name: 'Tidy list', description: 'Even rows that are quick to scan.' },
  agenda: { name: 'Schedule', description: 'Dates or numbers down the side, like a timetable.' },
};

/**
 * Arrangements that keep each updated template's own cards. Directory and agenda draw plain rows instead
 * of the template's special cards, so they are only offered where the template is built for them.
 */
const KEEPS_TEMPLATE_DESIGN: Record<string, readonly ContentLayout[]> = {
  frame: ['stack', 'grid', 'editorial'],
  journal: ['stack', 'editorial'],
  sound: ['stack', 'grid', 'editorial'],
  table: ['stack', 'editorial', 'directory'],
  persona: ['stack', 'grid', 'editorial'],
  market: ['stack', 'grid', 'editorial'],
  gather: ['stack', 'editorial', 'directory', 'agenda'],
  resume: ['stack', 'editorial'],
  canvas: ['stack', 'grid', 'editorial'],
  motion: ['stack', 'grid', 'editorial'],
  press: ['stack', 'editorial'],
};

export function templateArrangement(id: TemplateId | null, updated: boolean): ContentLayout | undefined {
  if (!id) return undefined;
  return getTemplateDefinition(id, updated ? 'current' : 'legacy').themeConfig.contentLayout ?? 'stack';
}

/** The arrangements a creator can pick for this page, in plain words. */
export function arrangementOptions(theme: ThemeConfig): ArrangementOption[] {
  const composition = resolveComposition(theme.composition);
  const id = composition ? composition.templateId : currentTemplate(theme).id;
  const designed = templateArrangement(id, Boolean(composition));
  const offered = new Set<ContentLayout>(composition ? KEEPS_TEMPLATE_DESIGN[composition.templateId] ?? ALL : ALL);
  const selected = theme.contentLayout || 'stack';
  const options = ALL.filter(value => offered.has(value)).map(value => ({
    value, designed: value === designed, description: NAMES[value].description,
    label: value === designed ? `Designed layout (${NAMES[value].name})` : NAMES[value].name,
  }));
  // A page saved with a plain-row layout keeps working; say so honestly instead of hiding the current choice.
  if (!offered.has(selected)) options.push({ value: selected, designed: false, label: `${NAMES[selected].name} (plain rows)`,
    description: `${NAMES[selected].description} This template's special cards are replaced by simple rows.` });
  return options;
}

/** True when the choice only changes the look on wide screens, so a phone preview cannot show it. */
export function arrangementNeedsWideScreen(value: ContentLayout | undefined, width: ThemeConfig['contentWidth']): boolean {
  return value === 'grid' || value === 'editorial' || width === 'wide';
}
