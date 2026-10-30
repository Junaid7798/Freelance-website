import type { LayoutSection, PageLayout } from '../pageLayoutTypes';
import { isRecord } from '../handles';
import { validateCreatorCanvas } from './creatorCanvas';
import { validateCreatorAppearance } from './creatorAppearance';
import { isJsonbSafeText, truncateText } from './values';

export const SECTION_NAME_ERROR = 'Section names cannot contain control or unpaired characters.';
const SECTION_ID = /^[a-z0-9-]{1,40}$/;
const ARRANGEMENTS = ['list', 'grid', 'carousel'] as const;
const ASPECTS = ['auto', 'square', 'portrait', 'landscape'] as const;
const GAPS = ['tight', 'normal', 'roomy'] as const;
const ALIGNS = ['start', 'center'] as const;
const SPACING = ['none', 's', 'm', 'l'] as const;
const SURFACES = ['none', 'tint', 'card', 'inverse'] as const;
const WIDTHS = ['content', 'full-bleed'] as const;

function option<const T extends readonly string[]>(value: unknown, values: T, fallback: T[number]): T[number] {
  return values.find(item => item === value) ?? fallback;
}

function section(value: unknown): LayoutSection | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || !SECTION_ID.test(value.id)) return undefined;
  const result: LayoutSection = {
    id: value.id,
    arrangement: option(value.arrangement, ARRANGEMENTS, 'list'),
    columns: [1, 2, 3, 4].includes(value.columns as number) ? value.columns as 1 | 2 | 3 | 4 : 1,
    mobileColumns: [1, 2].includes(value.mobileColumns as number) ? value.mobileColumns as 1 | 2 : 1,
    aspect: option(value.aspect, ASPECTS, 'auto'), gap: option(value.gap, GAPS, 'normal'),
    align: option(value.align, ALIGNS, 'start'), spaceAbove: option(value.spaceAbove, SPACING, 'none'),
    surface: option(value.surface, SURFACES, 'none'), width: option(value.width, WIDTHS, 'content'),
  };
  if (typeof value.name === 'string' && !isJsonbSafeText(value.name)) throw new Error(SECTION_NAME_ERROR);
  if (typeof value.name === 'string' && value.name.trim()) result.name = truncateText(value.name.trim(), 40);
  return result;
}

export function validatePageLayout(value: unknown): PageLayout | undefined {
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2) || typeof value.enabled !== 'boolean' || !Array.isArray(value.sections)) return undefined;
  if (value.version === 2 && (value.sections.length > 12 || Object.keys(value).some(key => !['version', 'enabled', 'sections', 'canvas', 'appearance'].includes(key)))) return undefined;
  if (value.version === 1 && Object.hasOwn(value, 'appearance')) return undefined;
  const sections: LayoutSection[] = [];
  const ids = new Set<string>();
  for (const item of value.sections) {
    const clean = section(item);
    if (!clean || ids.has(clean.id)) {
      if (value.version === 2) return undefined;
      continue;
    }
    if (value.version === 2 && isRecord(item) && Object.entries(item).some(([key, entry]) => !Object.hasOwn(clean, key) || clean[key as keyof LayoutSection] !== entry)) return undefined;
    ids.add(clean.id);
    sections.push(clean);
    if (sections.length === 12) break;
  }
  if (!sections.length) return undefined;
  if (value.version === 1) return { version: 1, enabled: value.enabled, sections };
  const canvas = validateCreatorCanvas(value.canvas);
  if (!canvas) return undefined;
  if (!Object.hasOwn(value, 'appearance')) return { version: 2, enabled: value.enabled, sections, canvas };
  const appearance = validateCreatorAppearance(value.appearance);
  return appearance ? { version: 2, enabled: value.enabled, sections, canvas, appearance } : undefined;
}
