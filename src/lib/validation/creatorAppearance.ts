import {
  ALIGNS, APPEARANCE_LIMITS, BLOCK_RADII, BLOCK_SHADOWS, BLOCK_SURFACES, BORDER_WEIGHTS, COLOR_REF_PATTERN, HEADER_NAME_SCALES, HEADER_RULES,
  IMAGE_FITS, SECTION_DIVIDERS, STEPS, TITLE_CASES, TITLE_FONTS, TITLE_SCALES, TITLE_WEIGHTS,
  type AppearancePreset, type BlockAppearance, type BlockStyle, type CreatorAppearance, type HeaderStyle, type SectionAppearance, type SectionStyle,
} from '../creatorAppearanceTypes';
import { isRecord } from '../handles';
import { isJsonbSafeText } from './values';

const SECTION_ID = /^[a-z0-9-]{1,40}$/;
const PRESET_ID = /^[a-z0-9-]{1,40}$/;

type Rule = (value: unknown) => boolean;
const oneOf = (values: readonly string[]): Rule => value => typeof value === 'string' && values.includes(value);
const colour: Rule = value => typeof value === 'string' && COLOR_REF_PATTERN.test(value);
const flag: Rule = value => typeof value === 'boolean';

export const BLOCK_STYLE_RULES: Record<keyof BlockStyle, Rule> = {
  surface: oneOf(BLOCK_SURFACES), fill: colour, ink: colour, border: colour, borderWeight: oneOf(BORDER_WEIGHTS),
  radius: oneOf(BLOCK_RADII), padding: oneOf(STEPS), shadow: oneOf(BLOCK_SHADOWS), titleFont: oneOf(TITLE_FONTS),
  titleScale: oneOf(TITLE_SCALES), titleWeight: oneOf(TITLE_WEIGHTS), titleCase: oneOf(TITLE_CASES), align: oneOf(ALIGNS),
  imageFit: oneOf(IMAGE_FITS),
};
export const SECTION_STYLE_RULES: Record<keyof SectionStyle, Rule> = {
  fill: colour, ink: colour, padding: oneOf(STEPS), divider: oneOf(SECTION_DIVIDERS), accentRule: flag, headingScale: oneOf(TITLE_SCALES),
};
export const HEADER_STYLE_RULES: Record<keyof HeaderStyle, Rule> = {
  nameScale: oneOf(HEADER_NAME_SCALES), nameFont: oneOf(TITLE_FONTS), rule: oneOf(HEADER_RULES),
};

/** Rejects, never repairs: an unknown key, an unknown value or an explicit undefined makes the whole style invalid. */
function style<T extends object>(value: unknown, rules: Record<string, Rule>): T | undefined {
  if (!isRecord(value)) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!Object.hasOwn(rules, key) || !rules[key](entry)) return undefined;
    clean[key] = entry;
  }
  return clean as T;
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every(key => keys.includes(key));
}

function entries<K extends string, S extends object>(value: unknown, idKey: K, max: number, validId: (id: string) => boolean,
  rules: Record<string, Rule>): ({ [P in K]: string } & { style: S })[] | undefined {
  if (!Array.isArray(value) || value.length > max) return undefined;
  const seen = new Set<string>();
  const result: ({ [P in K]: string } & { style: S })[] = [];
  for (const item of value) {
    if (!isRecord(item) || !hasOnlyKeys(item, [idKey, 'style']) || typeof item[idKey] !== 'string') return undefined;
    const id = item[idKey] as string;
    const clean = style<S>(item.style, rules);
    if (!validId(id) || seen.has(id) || !clean) return undefined;
    seen.add(id);
    result.push({ [idKey]: id, style: clean } as { [P in K]: string } & { style: S });
  }
  return result;
}

/** The same canonical-text rule as section names: jsonb safe, already trimmed, 1 to 40 UTF-16 code units. */
function presetName(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= APPEARANCE_LIMITS.presetNameLength
    && isJsonbSafeText(value) && value === value.trim();
}

function presets(value: unknown): AppearancePreset[] | undefined {
  if (!Array.isArray(value) || value.length > APPEARANCE_LIMITS.presets) return undefined;
  const seen = new Set<string>();
  const result: AppearancePreset[] = [];
  for (const item of value) {
    if (!isRecord(item) || !hasOnlyKeys(item, ['id', 'name', 'style']) || typeof item.id !== 'string' || !PRESET_ID.test(item.id) || seen.has(item.id) || !presetName(item.name)) return undefined;
    const clean = style<BlockStyle>(item.style, BLOCK_STYLE_RULES);
    if (!clean) return undefined;
    seen.add(item.id);
    result.push({ id: item.id, name: item.name, style: clean });
  }
  return result;
}

/**
 * Structural validation only. That block and section identifiers refer to real content is checked beside the
 * canvas references, because it needs the whole profile.
 */
export function validateCreatorAppearance(value: unknown): CreatorAppearance | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, ['version', 'blocks', 'sections', 'header', 'presets']) || value.version !== 1) return undefined;
  const blocks = entries<'blockId', BlockStyle>(value.blocks, 'blockId', APPEARANCE_LIMITS.blocks, id => id.length > 0 && id.length <= 100, BLOCK_STYLE_RULES);
  const sections = entries<'sectionId', SectionStyle>(value.sections, 'sectionId', APPEARANCE_LIMITS.sections, id => SECTION_ID.test(id), SECTION_STYLE_RULES);
  const cleanPresets = presets(value.presets);
  if (!blocks || !sections || !cleanPresets) return undefined;
  const header = Object.hasOwn(value, 'header') ? style<HeaderStyle>(value.header, HEADER_STYLE_RULES) : undefined;
  if (Object.hasOwn(value, 'header') && !header) return undefined;
  return { version: 1, blocks: blocks as BlockAppearance[], sections: sections as SectionAppearance[], ...(header ? { header } : {}), presets: cleanPresets };
}
