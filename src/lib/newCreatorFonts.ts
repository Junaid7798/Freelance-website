import { Big_Shoulders, Fraunces, Instrument_Serif } from 'next/font/google';
import type { ThemeConfig } from './types';
import { extendedFontSuffix } from './extendedFonts';

export const instrumentSerif = Instrument_Serif({
  subsets: ['latin'], weight: '400', style: ['normal', 'italic'],
  variable: '--font-instrument-serif', display: 'swap', preload: false,
});
export const fraunces = Fraunces({
  subsets: ['latin'], variable: '--font-fraunces', display: 'swap', preload: false,
});
export const bigShoulders = Big_Shoulders({
  subsets: ['latin'], weight: ['600', '700'], variable: '--font-big-shoulders', display: 'swap', preload: false,
  adjustFontFallback: false, fallback: ['Arial', 'sans-serif'],
});

export const newCreatorFontVariables = [instrumentSerif.variable, fraunces.variable, bigShoulders.variable].join(' ');
const NEW_FONTS = ['instrument-serif', 'fraunces', 'big-shoulders'];

export function additionalCreatorFontVariables(theme: ThemeConfig): string {
  const core = NEW_FONTS.includes(theme.fontFamily || '') || NEW_FONTS.includes(theme.titleFontFamily || '') ? ` ${newCreatorFontVariables}` : '';
  return `${core}${extendedFontSuffix(theme.fontFamily, theme.titleFontFamily)}`;
}
