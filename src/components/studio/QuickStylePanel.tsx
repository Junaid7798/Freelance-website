import { useState, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { FONT_OPTIONS, getButtonInlineStyle } from '@/lib/themePresets';
import { recommendedFontPairs, recommendedPalettes, matchesThemePatch, currentTemplate } from '@/lib/studio/quickStyle';
import { Select } from './Fields';

type QuickChoice = 'colors' | 'fonts' | 'layout' | 'buttons';
const CHOICES: readonly { id: QuickChoice; name: string; sample: string }[] = [
  { id: 'colors', name: 'Colors', sample: 'palette' }, { id: 'fonts', name: 'Fonts', sample: 'Aa' },
  { id: 'layout', name: 'Layout', sample: 'layout' }, { id: 'buttons', name: 'Buttons', sample: 'button' },
];

export function QuickStylePanel({ theme, onChange }: { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void }): ReactElement {
  const [choice, setChoice] = useState<QuickChoice | null>(null);
  const templateId = currentTemplate(theme).id ?? 'canvas';
  const palettes = recommendedPalettes(templateId, theme);
  const fontPairs = recommendedFontPairs(templateId, theme);
  return <div className="studio-quick-style"><p className="studio-hint">Small changes, your own direction. Pick one detail to work on.</p>
    <div className="studio-quick-grid">{CHOICES.map(item => <button key={item.id} type="button" aria-expanded={choice === item.id} aria-controls="quick-style-chooser" onClick={() => setChoice(choice === item.id ? null : item.id)}>
      <span className={`quick-choice-sample quick-sample-${item.sample}`} aria-hidden="true">{item.sample === 'palette' ? <><i style={{ background: theme.bgColor }} /><i style={{ background: theme.accentColor }} /><i style={{ background: theme.titleColor }} /></> : item.sample === 'layout' ? <><i /><i /><i /></> : item.sample === 'button' ? <i style={getButtonInlineStyle(theme)}>Your link</i> : item.sample}</span><strong>{item.name}</strong></button>)}</div>
    {choice && <div id="quick-style-chooser" className="studio-quick-chooser"><div className="studio-section-heading"><h3>{CHOICES.find(item => item.id === choice)?.name}</h3><button type="button" onClick={() => setChoice(null)}>Close</button></div>
      {choice === 'colors' && <><p className="studio-hint">Three palettes to suit your template. Your images and background type stay as you set them.</p><div className="studio-palette-options">{palettes.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span aria-hidden="true">{[item.patch.bgColor, item.patch.accentColor, item.patch.titleColor].map((color, index) => <i key={index} style={{ background: color }} />)}</span><strong>{item.name}</strong></button>)}</div></>}
      {choice === 'fonts' && <div className="studio-font-pairs">{fontPairs.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.titleFontFamily)?.cssFamily }}>Your own point of view.</span><small style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.fontFamily)?.cssFamily }}>A little about you. A place for your work.</small><strong>{item.name}</strong></button>)}</div>}
      {choice === 'layout' && <><Select label="Content arrangement" value={theme.contentLayout || 'stack'} options={[{ value: 'stack', label: 'Stack' }, { value: 'grid', label: 'Grid' }, { value: 'editorial', label: 'Editorial' }, { value: 'directory', label: 'Directory' }, { value: 'agenda', label: 'Agenda' }]} onChange={contentLayout => onChange({ contentLayout })} /><Select label="Content width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} /><Select label="Spacing" value={theme.density || 'comfortable'} options={[{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }]} onChange={density => onChange({ density })} /></>}
      {choice === 'buttons' && <div className="studio-button-choices">{(['fill', 'outline', 'soft-shadow'] as const).map(buttonStyle => <button type="button" key={buttonStyle} aria-pressed={theme.buttonStyle === buttonStyle} onClick={() => onChange({ buttonStyle })}><span style={getButtonInlineStyle({ ...theme, buttonStyle })}>Your next destination</span><strong>{buttonStyle === 'fill' ? 'Solid' : buttonStyle === 'outline' ? 'Outline' : 'Soft shadow'}</strong></button>)}</div>}
    </div>}
  </div>;
}
