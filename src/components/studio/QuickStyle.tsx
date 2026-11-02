'use client';

import { useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { paletteFromAccent, type PaletteMode } from '@/lib/studio/accentPalette';
import { currentTemplate, matchesThemePatch, recommendedFontPairs, recommendedPalettes } from '@/lib/studio/quickStyle';

/**
 * The fastest way to a good look: this template's own colours and type, plus its curated alternatives, one tap each.
 * Everything below it stays available, so Quick style is a starting point and never a limit.
 */
export function QuickStyle({ theme, applyTheme, disabled = false }: { readonly theme: ThemeConfig; readonly applyTheme: (next: ThemeConfig) => void; readonly disabled?: boolean }): ReactElement | null {
  const id = currentTemplate(theme).id;
  const palettes = useMemo(() => (id ? recommendedPalettes(id, theme) : []), [id, theme]);
  const fonts = useMemo(() => (id ? recommendedFontPairs(id, theme) : []), [id, theme]);
  const [accent, setAccent] = useState('#3155e7');
  const [mode, setMode] = useState<PaletteMode>('light');
  const generated = useMemo(() => paletteFromAccent(accent, mode), [accent, mode]);
  // Only browsers that ship the EyeDropper API show the button; the server and the first client render agree on "no".
  const canPickFromScreen = useSyncExternalStore(() => () => {}, () => 'EyeDropper' in window, () => false);
  const pickFromScreen = async (): Promise<void> => {
    try {
      const EyeDropperApi = (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
      const result = await new EyeDropperApi().open();
      setAccent(result.sRGBHex.toLowerCase());
    } catch { /* The visitor closed the picker. */ }
  };
  if (!id) return null;
  return <section className="studio-quick" aria-labelledby="studio-quick-title">
    <h4 id="studio-quick-title">Quick style</h4>
    <p className="studio-quick-lede">Start here, then fine-tune anything below. Nothing is locked.</p>
    <div className="studio-quick-row" role="group" aria-label="Colour schemes">
      {palettes.map(palette => <button type="button" key={palette.id} disabled={disabled} aria-pressed={matchesThemePatch(theme, palette.patch)} onClick={() => applyTheme({ ...theme, ...palette.patch })}>
        <i aria-hidden="true" style={{ '--bg': palette.patch.bgColor, '--ink': palette.patch.titleColor, '--accent': palette.patch.accentColor } as CSSProperties}><b /><b /></i>
        <span>{palette.name}</span>
      </button>)}
    </div>
    <div className="studio-quick-row studio-quick-fonts" role="group" aria-label="Type pairings">
      {fonts.map(pair => <button type="button" key={pair.id} disabled={disabled} aria-pressed={matchesThemePatch(theme, pair.patch)} onClick={() => applyTheme({ ...theme, ...pair.patch })}>
        <span>{pair.name}</span>
      </button>)}
    </div>
    <div className="studio-quick-own">
      <h4>Start from one colour</h4>
      <p className="studio-quick-lede">Pick any colour you love. We build a readable page around it.</p>
      <div className="studio-quick-own-row">
        <input type="color" aria-label="Your colour" value={accent} disabled={disabled} onChange={event => setAccent(event.target.value.toLowerCase())} />
        {canPickFromScreen && <button type="button" disabled={disabled} onClick={() => void pickFromScreen()}>Pick from screen</button>}
        <div className="studio-quick-own-mode" role="group" aria-label="Light or dark page">
          <button type="button" aria-pressed={mode === 'light'} onClick={() => setMode('light')}>Light</button>
          <button type="button" aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>Dark</button>
        </div>
        <i aria-hidden="true" className="studio-quick-own-swatch" style={{ '--bg': generated.bgColor, '--ink': generated.titleColor, '--accent': generated.accentColor } as CSSProperties}><b /><b /></i>
        <button type="button" className="studio-primary" disabled={disabled} onClick={() => applyTheme({ ...theme, ...generated })}>Use this</button>
      </div>
    </div>
  </section>;
}
