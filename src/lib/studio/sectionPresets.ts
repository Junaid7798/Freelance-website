import type { SectionPatch } from './pageLayout';

export interface SectionPreset {
  id: string;
  label: string;
  settings: SectionPatch;
}

export const SECTION_PRESETS: readonly SectionPreset[] = [
  { id: 'stack', label: 'Simple stack', settings: { arrangement: 'list', columns: 1, mobileColumns: 1, gap: 'normal', surface: 'none', width: 'content' } },
  { id: 'grid', label: 'Two-column grid', settings: { arrangement: 'grid', columns: 2, mobileColumns: 1, gap: 'normal', surface: 'none', width: 'content' } },
  { id: 'feature', label: 'Featured section', settings: { arrangement: 'list', columns: 1, mobileColumns: 1, gap: 'roomy', surface: 'card', width: 'content' } },
];
