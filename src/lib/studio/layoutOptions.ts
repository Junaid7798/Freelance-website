import type { ThemeConfig } from '../types';
import { PRESENTATIONS, type ContentLayout, type ProfileLayout } from '../themeTypes';
import type { AppearanceScope } from './appearanceScope';
import { arrangementOptions, NAMES as ARRANGEMENT_NAMES } from './arrangements';
import { resetAppearanceSection } from './themeReset';
import { STYLE_REASONS } from './styleRegistry';

/**
 * What the Layout section offers, in plain data. Only values the theme validator really accepts appear here:
 * the header has three styles (headerLayout) and three alignments (profileLayout); there is no split header.
 */
export type HeaderStyle = NonNullable<ThemeConfig['headerLayout']>;

export interface PickerOption<T extends string> { readonly value: T; readonly label: string; readonly hint: string }

export function headerStyleOptions(updated: boolean): readonly PickerOption<HeaderStyle>[] {
  return [
    { value: 'classic', label: updated ? 'No cover image' : 'Avatar on top', hint: 'Photo and name at the top' },
    { value: 'hero', label: 'Large cover', hint: 'A tall picture behind the header' },
    { value: 'banner', label: 'Slim cover', hint: 'A thin picture strip' },
  ];
}

export const ALIGNMENT_OPTIONS: readonly PickerOption<ProfileLayout>[] = [
  { value: 'centered', label: 'Centered', hint: 'Photo and name in the middle' },
  { value: 'left-aligned', label: 'Left', hint: 'Photo and name on the left' },
  { value: 'card', label: 'Profile card', hint: 'A card holding photo and name' },
];

export interface ResolvedHeader { header: HeaderStyle; cover: string; hasCover: boolean }

/** The header style in force and the cover it would show; the same rule the Header controls have always used. */
export function resolveHeader(theme: ThemeConfig, avatarUrl = '', archetypeId?: string): ResolvedHeader {
  const header = theme.headerLayout || (archetypeId === 'editorial' ? 'hero' : 'classic');
  const presentation = PRESENTATIONS.find(item => item === theme.presentation);
  const cover = theme.coverImageUrl ?? (header === 'hero' || header === 'banner' ? theme.bgImageUrl || (presentation ? '' : avatarUrl) : '');
  return { header, cover, hasCover: Boolean(cover) };
}

/** True for the two styles that are built on a picture. */
export function isCoverStyle(style: HeaderStyle): boolean {
  return style !== 'classic';
}

export const NO_COVER_HINT = 'There is no cover image yet, so the page shows no cover. Add one under Cover image below.';

/** Said under the header picker when the chosen style has nothing to draw. Null when it is fine. */
export function coverHint(resolved: ResolvedHeader): string | null {
  return isCoverStyle(resolved.header) && !resolved.hasCover ? NO_COVER_HINT : null;
}

/** The second line of the note under the header picker: which chosen cover style is waiting for an image. Null when nothing is waiting. */
export function pendingCoverLine(resolved: ResolvedHeader, scope: AppearanceScope): string | null {
  if (!isCoverStyle(resolved.header) || resolved.hasCover) return null;
  const chosen = headerStyleOptions(scope.updated).find(option => option.value === resolved.header)?.label ?? 'The cover';
  return `${chosen} shows once you add an image`;
}

/** The header style that really shows: a cover style with no cover image draws the plain header. */
export function shownHeader(resolved: ResolvedHeader): HeaderStyle {
  return isCoverStyle(resolved.header) && !resolved.hasCover ? 'classic' : resolved.header;
}

const ALIGNMENT_NAMES = { centered: 'Centered', 'left-aligned': 'Left aligned', card: 'Profile card' } as const;

/** The caption under the Layout picture: names the chosen header, and says when its cover image is still missing. */
export function headerSummary(theme: ThemeConfig, scope: AppearanceScope, avatarUrl = '', archetypeId?: string): string {
  const resolved = resolveHeader(theme, avatarUrl, archetypeId);
  const options = headerStyleOptions(scope.updated);
  const inactive = isCoverStyle(resolved.header) && !resolved.hasCover;
  const chosen = options.find(option => option.value === resolved.header)?.label ?? 'Avatar on top';
  // A cover style that is picked but has no image says so briefly, rather than contradicting the highlighted choice; the note under the picker says what to do.
  const name = inactive ? 'No cover yet' : chosen;
  return `${name} · ${ALIGNMENT_NAMES[theme.profileLayout || 'centered']}`;
}

export interface ArrangementPick { value: ContentLayout; label: string; hint: string; designed: boolean; plain: boolean }

/** The arrangements for this page with short names for a thumbnail grid. Offers exactly what arrangementOptions allows. */
export function arrangementPicks(theme: ThemeConfig): ArrangementPick[] {
  const selected = theme.contentLayout || 'stack';
  return arrangementOptions(theme).map(option => ({
    value: option.value, designed: option.designed, label: ARRANGEMENT_NAMES[option.value].name,
    hint: ARRANGEMENT_NAMES[option.value].description,
    // A plain-row layout the template does not offer is still shown for a page saved with it.
    plain: option.value === selected && option.label.endsWith('(plain rows)'),
  }));
}

/** Whether going back to the template's own arrangement would change anything (it may be "none set", which keeps the older look). */
export function canReturnToDefaultArrangement(theme: ThemeConfig): boolean {
  return resetAppearanceSection(theme, ['contentLayout']).contentLayout !== theme.contentLayout;
}

export function defaultArrangementTheme(theme: ThemeConfig): ThemeConfig {
  return resetAppearanceSection(theme, ['contentLayout']);
}

/** Arrow keys, Home and End move a radio group's choice. Right and Down go forward, Left and Up back, and both ends wrap. */
export function nextRadioIndex(key: string, index: number, count: number): number | null {
  if (count < 1 || index < 0 || index >= count) return null;
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': return (index + 1) % count;
    case 'ArrowLeft': case 'ArrowUp': return (index - 1 + count) % count;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}

/** A choice made of ordered stops. The slider's position is the stop's index, so only real values can be reached. */
export interface Stop<T extends string> { readonly value: T; readonly label: string }

export function stopIndex<T extends string>(stops: readonly Stop<T>[], value: T | undefined, fallback: T): number {
  const found = stops.findIndex(stop => stop.value === (value ?? fallback));
  return found < 0 ? Math.max(0, stops.findIndex(stop => stop.value === fallback)) : found;
}

export function stopAt<T extends string>(stops: readonly Stop<T>[], index: number): Stop<T> {
  return stops[Math.min(stops.length - 1, Math.max(0, Math.round(index)))];
}

type ButtonShapeValue = NonNullable<ThemeConfig['buttonShape']>;
type ButtonStyleValue = NonNullable<ThemeConfig['buttonStyle']>;
type DensityValue = NonNullable<ThemeConfig['density']>;

/** Ordered from sharp to round; the pixel radius is what the renderer draws (getButtonInlineStyle). */
export const RADIUS_STOPS: readonly (Stop<ButtonShapeValue> & { px: number })[] = [
  { value: 'square', label: 'Square', px: 0 }, { value: 'rounded-lg', label: 'Soft', px: 8 }, { value: 'rounded', label: 'Round', px: 16 }, { value: 'pill', label: 'Pill', px: 999 },
];
export const SPACING_STOPS: readonly (Stop<DensityValue> & { gap: number })[] = [
  { value: 'compact', label: 'Tight', gap: 3 }, { value: 'comfortable', label: 'Comfortable', gap: 9 },
];
/** None, soft and hard are the three fill styles that differ only in their shadow; outline and glass have none to adjust. */
export const SHADOW_STOPS: readonly Stop<ButtonStyleValue>[] = [
  { value: 'fill', label: 'None' }, { value: 'soft-shadow', label: 'Soft' }, { value: 'hard-shadow', label: 'Hard' },
];

export const OUTLINE_SHADOW_HINT = 'Outline and glass links have no shadow. Choose Fill under Buttons to add one.';

/** Why the corner or shadow slider cannot be used on this page, or null when it can. */
export function cornerUnavailable(scope: AppearanceScope): string | null {
  return scope.buttons ? null : STYLE_REASONS.buttons;
}
export function shadowUnavailable(theme: ThemeConfig, scope: AppearanceScope): string | null {
  if (!scope.buttons) return STYLE_REASONS.buttons;
  return SHADOW_STOPS.some(stop => stop.value === (theme.buttonStyle || 'fill')) ? null : OUTLINE_SHADOW_HINT;
}

/** Product links are blocks with product details; shop display options only matter when there is one. */
export function hasProductBlocks(blocks: readonly { metadata?: { product?: unknown } }[] | undefined): boolean {
  return Boolean(blocks?.some(block => block.metadata?.product));
}
