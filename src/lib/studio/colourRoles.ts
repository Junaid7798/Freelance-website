import type { ThemeConfig } from '../types';
import { parseMeshColors } from '../meshBackground';
import { normalizePickerHex } from './colorInput';
import { GRAPHIC_CONTRAST, TEXT_CONTRAST, contrastGrade, fixForContrast, worstContrast, type ContrastFix, type ContrastGrade } from './colorContrast';
import { linkLabelPair, pageBackdrops } from './contrast';

/**
 * The five colour roles of the Colour section, each tied to a real theme field. The theme has no separate "surface" colour (cards
 * take their fill from the button colour), so the roles are the ones the Design tab already edits: Background, Title, Text, Accent
 * and Button. Nothing here adds a theme field, so validation and the renderer are untouched.
 */
const PAGE_KEYS = ['bgColor', 'titleColor', 'bioColor', 'accentColor', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'socialIconColor', 'avatarBorderColor'] as const;
export type ColourField = typeof PAGE_KEYS[number];
export type RoleKey = 'bgColor' | 'titleColor' | 'bioColor' | 'accentColor' | 'buttonColor';

export interface ColourRole { readonly key: RoleKey; readonly label: string; readonly fallback: string }

/** The fallbacks match the colour fields below the role row, so a role opens on the colour its field shows. */
export const COLOUR_ROLES: readonly ColourRole[] = [
  { key: 'bgColor', label: 'Background', fallback: '#101114' },
  { key: 'titleColor', label: 'Title', fallback: '#f7f5f0' },
  { key: 'bioColor', label: 'Text', fallback: '#bdc0c7' },
  { key: 'accentColor', label: 'Accent', fallback: '#e9b86b' },
  { key: 'buttonColor', label: 'Button', fallback: '#22252b' },
];

/**
 * What a role does not do, said in one line under the tiles. Measured by recolouring every template: the roles reach the preview
 * everywhere except where a template draws a part from another role (Canvas colours its cards from Accent) or leaves a part
 * alone (Canvas and Press body text follows the title colour, so Text only reaches form notes and the footer).
 */
const TEMPLATE_ROLE_NOTES: Readonly<Record<string, readonly string[]>> = {
  canvas: ['In Canvas, the cards take Accent, not Button, and Text only reaches form notes and the footer.'],
  press: ['In Press, Text only reaches form notes and the footer.'],
};

const BUTTON_IDLE_NOTE = 'Button colour only recolours featured links and sign-up forms, and this page has none right now.';

export function roleNotes(templateId: string | null, linkButtons: boolean): string[] {
  const notes = [...(templateId ? TEMPLATE_ROLE_NOTES[templateId] ?? [] : [])];
  if (!linkButtons) notes.push(BUTTON_IDLE_NOTE);
  return notes;
}

export function colourRole(key: RoleKey): ColourRole {
  return COLOUR_ROLES.find(role => role.key === key) ?? COLOUR_ROLES[0];
}

/** The role's colour as #rrggbb, or null while the template still supplies it. */
export function roleColour(theme: ThemeConfig, key: ColourField): string | null {
  return normalizePickerHex(theme[key]);
}

/** The colour a popover opens on: the role's own, or the field fallback while the template supplies it. */
export function roleStart(theme: ThemeConfig, key: RoleKey): string {
  return roleColour(theme, key) ?? colourRole(key).fallback;
}

/** The theme with one role changed, with the same side effect the Background field has: a hand-picked page colour ends a brand wash. */
export function withRoleColour(theme: ThemeConfig, key: RoleKey, hex: string): ThemeConfig {
  return key === 'bgColor' ? { ...theme, bgColor: hex, bgFromBrand: undefined } : { ...theme, [key]: hex };
}

export interface RoleCheck { readonly behind: readonly string[]; readonly required: number; readonly against: string }
export type RoleCheckResult = { kind: 'check'; check: RoleCheck } | { kind: 'note'; message: string };

const solid = (theme: ThemeConfig): boolean => (theme.bgStyle || 'solid') === 'solid';

function setColours(theme: ThemeConfig, keys: readonly ColourField[]): string[] {
  return keys.flatMap(key => { const colour = roleColour(theme, key); return colour ? [colour] : []; });
}

/** The pair the Button role is judged by, named the way the popover shows it. */
export const LINK_LABEL_ON_BUTTON = 'Link label on button';

/**
 * What a role's colour must read against, and how strongly. A note replaces the check when there is nothing known to compare with.
 * `candidate` is the colour being tried for this role; the Button role needs it because a link label the person never set is derived from the button.
 */
export function roleCheck(theme: ThemeConfig, key: RoleKey, candidate?: string): RoleCheckResult {
  if (key === 'bgColor') {
    if (!solid(theme)) return { kind: 'note', message: 'Your background uses a picture, gradient or mesh. This colour sits under it, so readability is checked on the other colours.' };
    const behind = setColours(theme, ['titleColor', 'bioColor']);
    return behind.length ? { kind: 'check', check: { behind, required: TEXT_CONTRAST, against: 'Title and text' } }
      : { kind: 'note', message: 'Set a title or text colour to check readability against this background.' };
  }
  if (key === 'buttonColor') {
    if (theme.buttonStyle === 'outline') return { kind: 'note', message: 'Outline buttons have no fill, so this colour is not judged against the button text.' };
    const pair = linkLabelPair(theme, candidate ?? roleStart(theme, key));
    return pair ? { kind: 'check', check: { behind: [pair.label], required: TEXT_CONTRAST, against: 'Link label' } }
      : { kind: 'note', message: 'Set a button text colour in Buttons to check readability.' };
  }
  const behind = pageBackdrops(theme);
  if (!behind.length) return { kind: 'note', message: 'Set a background colour to check readability.' };
  return { kind: 'check', check: { behind, required: key === 'accentColor' ? GRAPHIC_CONTRAST : TEXT_CONTRAST, against: 'Background' } };
}

export interface RoleContrast { ratio: number; required: number; grade: ContrastGrade; pass: boolean; against: string }

/** How `candidate` reads in this role right now, judged by its weakest pairing. */
export function roleContrast(theme: ThemeConfig, key: RoleKey, candidate: string): RoleContrast | { note: string } {
  const result = roleCheck(theme, key, candidate);
  if (result.kind === 'note') return { note: result.message };
  const ratio = worstContrast(candidate, result.check.behind);
  if (ratio === null) return { note: 'Nothing to compare with yet.' };
  return { ratio, required: result.check.required, grade: contrastGrade(ratio), pass: ratio >= result.check.required, against: result.check.against };
}

/** Lightness-only nudge of `candidate` to the nearest passing value for this role. */
export function fixRoleContrast(theme: ThemeConfig, key: RoleKey, candidate: string): ContrastFix {
  const result = roleCheck(theme, key, candidate);
  return result.kind === 'check' ? fixForContrast(candidate, result.check.behind, result.check.required) : { status: 'impossible' };
}

/** Every colour the theme uses, once each and as #rrggbb: the fields above, then gradient and mesh stops. */
export function pageColours(theme: ThemeConfig, limit = 14): string[] {
  const found: string[] = [];
  const add = (value: string | undefined): void => {
    const hex = normalizePickerHex(value);
    if (hex && !found.includes(hex)) found.push(hex);
  };
  for (const key of PAGE_KEYS) add(theme[key]);
  for (const stop of theme.bgGradient?.match(/#[0-9a-f]{3,6}\b/gi) ?? []) add(stop);
  for (const stop of parseMeshColors(theme.bgMeshColors)) add(stop);
  return found.slice(0, limit);
}
