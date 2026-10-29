/**
 * Structured appearance for a version 2 page layout. Every key is optional and absent means "inherit".
 * Values are closed enums or a colour reference, never free numbers or CSS, so TypeScript and PostgreSQL validate identically.
 * This module is imported by the public renderer for its types only; keep it free of validation logic.
 */
export const COLOR_TOKENS = ['ink', 'muted', 'accent', 'surface', 'line', 'page'] as const;
export const COLOR_REF_PATTERN = /^(ink|muted|accent|surface|line|page|#[0-9a-f]{6})$/;
export const STEPS = ['none', 's', 'm', 'l'] as const;
export const BLOCK_SURFACES = ['none', 'tint', 'card', 'inverse', 'outline'] as const;
export const BORDER_WEIGHTS = ['none', 'hairline', 'strong'] as const;
export const BLOCK_RADII = ['none', 's', 'm', 'l', 'pill'] as const;
export const BLOCK_SHADOWS = ['none', 'soft', 'hard'] as const;
export const TITLE_FONTS = ['body', 'display'] as const;
export const TITLE_SCALES = ['s', 'm', 'l', 'xl'] as const;
export const TITLE_WEIGHTS = ['regular', 'medium', 'bold'] as const;
export const TITLE_CASES = ['none', 'upper'] as const;
export const ALIGNS = ['start', 'center'] as const;
export const IMAGE_FITS = ['cover', 'contain'] as const;
export const SECTION_DIVIDERS = ['none', 'top', 'bottom', 'both'] as const;
export const HEADER_NAME_SCALES = ['m', 'l', 'xl', 'display'] as const;
export const HEADER_RULES = ['none', 'below', 'accent-top'] as const;

export const APPEARANCE_LIMITS = { blocks: 60, sections: 12, presets: 8, presetNameLength: 40 } as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ColorRef = ColorToken | `#${string}`;
export type AppearanceStep = (typeof STEPS)[number];

export interface BlockStyle {
  surface?: (typeof BLOCK_SURFACES)[number];
  fill?: ColorRef;
  ink?: ColorRef;
  border?: ColorRef;
  borderWeight?: (typeof BORDER_WEIGHTS)[number];
  radius?: (typeof BLOCK_RADII)[number];
  padding?: AppearanceStep;
  shadow?: (typeof BLOCK_SHADOWS)[number];
  titleFont?: (typeof TITLE_FONTS)[number];
  titleScale?: (typeof TITLE_SCALES)[number];
  titleWeight?: (typeof TITLE_WEIGHTS)[number];
  titleCase?: (typeof TITLE_CASES)[number];
  align?: (typeof ALIGNS)[number];
  imageFit?: (typeof IMAGE_FITS)[number];
}

export interface SectionStyle {
  fill?: ColorRef;
  ink?: ColorRef;
  padding?: AppearanceStep;
  divider?: (typeof SECTION_DIVIDERS)[number];
  accentRule?: boolean;
  headingScale?: (typeof TITLE_SCALES)[number];
}

export interface HeaderStyle {
  nameScale?: (typeof HEADER_NAME_SCALES)[number];
  nameFont?: (typeof TITLE_FONTS)[number];
  rule?: (typeof HEADER_RULES)[number];
}

export interface BlockAppearance { blockId: string; style: BlockStyle; }
export interface SectionAppearance { sectionId: string; style: SectionStyle; }
export interface AppearancePreset { id: string; name: string; style: BlockStyle; }

export interface CreatorAppearance {
  version: 1;
  blocks: BlockAppearance[];
  sections: SectionAppearance[];
  header?: HeaderStyle;
  presets: AppearancePreset[];
}
