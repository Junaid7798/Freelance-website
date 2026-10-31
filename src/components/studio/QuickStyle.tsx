'use client';

import { useMemo, type CSSProperties, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { currentTemplate, matchesThemePatch, recommendedFontPairs, recommendedPalettes } from '@/lib/studio/quickStyle';

/**
 * The fastest way to a good look: this template's own colours and type, plus its curated alternatives, one tap each.
 * Everything below it stays available, so Quick style is a starting point and never a limit.
 */
export function QuickStyle({ theme, applyTheme, disabled = false }: { readonly theme: ThemeConfig; readonly applyTheme: (next: ThemeConfig) => void; readonly disabled?: boolean }): ReactElement | null {
  const id = currentTemplate(theme).id;
  const palettes = useMemo(() => (id ? recommendedPalettes(id, theme) : []), [id, theme]);
  const fonts = useMemo(() => (id ? recommendedFontPairs(id, theme) : []), [id, theme]);
  if (!id) return null;
  return <section className="studio-quick" aria-labelledby="studio-quick-title">
    <h3 id="studio-quick-title">Quick style</h3>
    <p className="studio-quick-lede">Start here, then fine-tune anything below. Nothing is locked.</p>
    <div className="studio-quick-row" role="group" aria-label="Color schemes">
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
  </section>;
}
