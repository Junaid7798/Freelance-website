import type { CSSProperties } from 'react';
import type { BlockStyle, CreatorAppearance, SectionStyle } from '@/lib/creatorAppearanceTypes';
import type { PageLayout, ThemeConfig } from '@/lib/types';
import { getFontFamily } from '@/lib/themePresets';

/**
 * Renderer side of builder appearance. Styling reaches the DOM only as data attributes (closed enums) and as custom properties
 * that hold either an alias of a profile colour or a lowercase six-digit hex. The renderer re-checks that shape because the
 * public bundle deliberately does not import the validator. A page with no styling produces no extra attributes at all.
 */
export interface AppearanceProps {
  attributes: Record<string, string>;
  style?: CSSProperties;
}

/** The keys the renderer understands. A test keeps these equal to the validator's, so an unknown key can never become an attribute. */
export const BLOCK_STYLE_KEYS: readonly string[] = ['surface', 'fill', 'ink', 'border', 'borderWeight', 'radius', 'padding', 'shadow', 'titleFont', 'titleScale', 'titleWeight', 'titleCase', 'align', 'imageFit'];
export const SECTION_STYLE_KEYS: readonly string[] = ['fill', 'ink', 'padding', 'divider', 'accentRule', 'headingScale'];
const TOKENS = new Set(['ink', 'muted', 'accent', 'surface', 'line', 'page']);
const HEX = /^#[0-9a-f]{6}$/;
const kebab = (key: string): string => key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

export function colorValue(ref: unknown): string | undefined {
  if (typeof ref !== 'string') return undefined;
  if (TOKENS.has(ref)) return `var(--ap-${ref})`;
  return HEX.test(ref) ? ref : undefined;
}

function collect(prefix: string, style: object | undefined, known: readonly string[], colors: readonly string[]): AppearanceProps | undefined {
  if (!style) return undefined;
  const attributes: Record<string, string> = {};
  const properties: Record<string, string> = {};
  for (const [key, value] of Object.entries(style)) {
    if (!known.includes(key)) continue;
    if (colors.includes(key)) {
      const color = colorValue(value);
      if (color) { attributes[`data-${prefix}-${kebab(key)}`] = 'true'; properties[`--${prefix}-${kebab(key)}`] = color; }
    } else if (typeof value === 'string' && /^[a-z0-9-]{1,12}$/.test(value)) attributes[`data-${prefix}-${kebab(key)}`] = value;
    else if (value === true) attributes[`data-${prefix}-${kebab(key)}`] = 'true';
  }
  if (!Object.keys(attributes).length) return undefined;
  attributes[`data-${prefix}`] = 'true';
  return { attributes, ...(Object.keys(properties).length ? { style: properties as CSSProperties } : {}) };
}

function appearanceOf(layout: PageLayout | undefined): CreatorAppearance | undefined {
  return layout?.version === 2 ? layout.appearance : undefined;
}

export function blockAppearance(layout: PageLayout | undefined, blockId: string): AppearanceProps | undefined {
  const entry = appearanceOf(layout)?.blocks.find(item => item.blockId === blockId);
  return collect('bs', entry?.style as BlockStyle | undefined, BLOCK_STYLE_KEYS, ['fill', 'ink', 'border']);
}

export function sectionAppearance(layout: PageLayout | undefined, sectionId: string): AppearanceProps | undefined {
  const entry = appearanceOf(layout)?.sections.find(item => item.sectionId === sectionId);
  return collect('ss', entry?.style as SectionStyle | undefined, SECTION_STYLE_KEYS, ['fill', 'ink']);
}

/** The few page-level values a styled block may need: the page colour and the two title fonts. Nothing is added to an unstyled page. */
export function appearanceThemeStyle(layout: PageLayout | undefined, theme: ThemeConfig): CSSProperties {
  const appearance = appearanceOf(layout);
  if (!appearance) return {};
  const styles: (BlockStyle | SectionStyle)[] = [...appearance.blocks.map(entry => entry.style), ...appearance.sections.map(entry => entry.style)];
  const usesPage = styles.some(style => Object.values(style).includes('page'));
  const usesFont = appearance.blocks.some(entry => entry.style.titleFont !== undefined);
  return {
    ...(usesPage ? { '--profile-page': theme.bgColor || '#111114' } : {}),
    ...(usesFont ? { '--ap-font-body': getFontFamily(theme.fontFamily), '--ap-font-display': getFontFamily(theme.titleFontFamily || theme.fontFamily) } : {}),
  } as CSSProperties;
}
