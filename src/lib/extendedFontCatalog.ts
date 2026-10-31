/**
 * The extra typefaces Studio offers beyond the core set: one list that the type, the picker, the validator and the loader share.
 * `extendedFonts.ts` loads each one with next/font; a test keeps the two files in step.
 */
export const EXTENDED_FONTS = [
  { id: 'manrope', name: 'Manrope', category: 'sans' },
  { id: 'dm-sans', name: 'DM Sans', category: 'sans' },
  { id: 'plus-jakarta-sans', name: 'Plus Jakarta Sans', category: 'sans' },
  { id: 'sora', name: 'Sora', category: 'sans' },
  { id: 'poppins', name: 'Poppins', category: 'sans' },
  { id: 'montserrat', name: 'Montserrat', category: 'sans' },
  { id: 'work-sans', name: 'Work Sans', category: 'sans' },
  { id: 'rubik', name: 'Rubik', category: 'sans' },
  { id: 'lexend', name: 'Lexend', category: 'sans' },
  { id: 'figtree', name: 'Figtree', category: 'sans' },
  { id: 'bricolage-grotesque', name: 'Bricolage Grotesque', category: 'sans' },
  { id: 'urbanist', name: 'Urbanist', category: 'sans' },
  { id: 'instrument-sans', name: 'Instrument Sans', category: 'sans' },
  { id: 'lora', name: 'Lora', category: 'serif' },
  { id: 'cormorant-garamond', name: 'Cormorant Garamond', category: 'serif' },
  { id: 'libre-baskerville', name: 'Libre Baskerville', category: 'serif' },
  { id: 'eb-garamond', name: 'EB Garamond', category: 'serif' },
  { id: 'newsreader', name: 'Newsreader', category: 'serif' },
  { id: 'source-serif', name: 'Source Serif', category: 'serif' },
  { id: 'bitter', name: 'Bitter', category: 'serif' },
  { id: 'young-serif', name: 'Young Serif', category: 'serif' },
  { id: 'gloock', name: 'Gloock', category: 'serif' },
  { id: 'anton', name: 'Anton', category: 'display' },
  { id: 'bebas-neue', name: 'Bebas Neue', category: 'display' },
  { id: 'abril-fatface', name: 'Abril Fatface', category: 'display' },
  { id: 'unbounded', name: 'Unbounded', category: 'display' },
  { id: 'archivo-black', name: 'Archivo Black', category: 'display' },
  { id: 'oswald', name: 'Oswald', category: 'display' },
  { id: 'syne', name: 'Syne', category: 'display' },
  { id: 'cinzel', name: 'Cinzel', category: 'display' },
  { id: 'marcellus', name: 'Marcellus', category: 'display' },
  { id: 'caveat', name: 'Caveat', category: 'script' },
  { id: 'dancing-script', name: 'Dancing Script', category: 'script' },
  { id: 'space-mono', name: 'Space Mono', category: 'mono' },
  { id: 'ibm-plex-mono', name: 'IBM Plex Mono', category: 'mono' },
  { id: 'dm-mono', name: 'DM Mono', category: 'mono' },
] as const;

export type ExtendedFontId = typeof EXTENDED_FONTS[number]['id'];
export type ExtendedFontCategory = typeof EXTENDED_FONTS[number]['category'];

export const EXTENDED_FONT_IDS: readonly ExtendedFontId[] = EXTENDED_FONTS.map(font => font.id);

const FALLBACKS: Record<ExtendedFontCategory, string> = {
  sans: 'system-ui, sans-serif', serif: 'Georgia, serif', display: 'Impact, sans-serif', script: 'cursive', mono: 'var(--font-geist-mono), monospace',
};

export function extendedFontCssFamily(id: ExtendedFontId): string {
  const font = EXTENDED_FONTS.find(item => item.id === id);
  return `var(--font-${id}), ${FALLBACKS[font?.category ?? 'sans']}`;
}
