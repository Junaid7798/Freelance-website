'use client';

import { useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { paletteFromAccent, type PaletteMode } from '@/lib/studio/accentPalette';

type EyeDropperApi = new () => { open: () => Promise<{ sRGBHex: string }> };

/** Only browsers that ship the EyeDropper API show the button; the server and the first client render agree on "no". */
function useCanPickFromScreen(): boolean {
  return useSyncExternalStore(() => () => {}, () => 'EyeDropper' in window, () => false);
}

async function readScreenColour(): Promise<string | null> {
  try {
    const Api = (window as unknown as { EyeDropper: EyeDropperApi }).EyeDropper;
    return (await new Api().open()).sRGBHex.toLowerCase();
  } catch { return null; /* The visitor closed the picker. */ }
}

/**
 * One colour in, a whole readable palette out. It lives in Colour with the other ways to choose colours, and only applies when "Use this" is pressed,
 * on top of the current theme, so fonts, images and layout stay as they are.
 */
export function ColourFromOne({ theme, applyTheme }: { readonly theme: ThemeConfig; readonly applyTheme: (next: ThemeConfig) => void }): ReactElement {
  const [accent, setAccent] = useState('#3155e7');
  const [mode, setMode] = useState<PaletteMode>('light');
  const generated = useMemo(() => paletteFromAccent(accent, mode), [accent, mode]);
  const canPickFromScreen = useCanPickFromScreen();
  const pickFromScreen = async (): Promise<void> => {
    const picked = await readScreenColour();
    if (picked) setAccent(picked);
  };
  return <div className="studio-from-one">
    <h4 className="studio-inspector-subhead">Start from one colour</h4>
    <p className="studio-hint">Pick any colour you love. We build a readable page around it.</p>
    <div className="studio-from-one-row">
      <input type="color" aria-label="Your colour" value={accent} onChange={event => setAccent(event.target.value.toLowerCase())} />
      {canPickFromScreen && <button type="button" onClick={() => void pickFromScreen()}>Pick from screen</button>}
      <div className="studio-from-one-mode" role="group" aria-label="Light or dark page">
        <button type="button" aria-pressed={mode === 'light'} onClick={() => setMode('light')}>Light</button>
        <button type="button" aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>Dark</button>
      </div>
      <i role="img" aria-label={`Preview: ${mode} page, background ${generated.bgColor}, accent ${generated.accentColor}`} className="studio-from-one-swatch" style={{ '--bg': generated.bgColor, '--ink': generated.titleColor, '--accent': generated.accentColor } as CSSProperties}><b /><b /></i>
      <button type="button" className="studio-primary" onClick={() => applyTheme({ ...theme, ...generated })}>Use this</button>
    </div>
  </div>;
}
