import { useState, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { FONT_OPTIONS, getButtonInlineStyle } from '@/lib/themePresets';
import { recommendedFontPairs, recommendedPalettes, matchesThemePatch, currentTemplate } from '@/lib/studio/quickStyle';
import { appearanceScope, type AppearanceContent } from '@/lib/studio/appearanceScope';
import { LayoutControls } from './LayoutControls';

type QuickChoice = 'colors' | 'fonts' | 'layout' | 'buttons';
const CHOICES: readonly { id: QuickChoice; name: string; sample: string }[] = [
  { id: 'colors', name: 'Colors', sample: 'palette' }, { id: 'fonts', name: 'Fonts', sample: 'Aa' },
  { id: 'layout', name: 'Layout', sample: 'layout' }, { id: 'buttons', name: 'Buttons', sample: 'button' },
];

interface QuickStylePanelProps {
  theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void;
  /** Page content, used to hide options that would change nothing visible. */
  content?: AppearanceContent; onChangeTemplate?: () => void;
}

export function QuickStylePanel({ theme, onChange, content, onChangeTemplate }: QuickStylePanelProps): ReactElement {
  const [choice, setChoice] = useState<QuickChoice | null>(null);
  const scope = appearanceScope(theme, content);
  const templateId = currentTemplate(theme).id ?? 'canvas';
  const palettes = recommendedPalettes(templateId, theme);
  const fontPairs = recommendedFontPairs(templateId, theme);
  const choices = CHOICES.filter(item => item.id !== 'buttons' || scope.buttons).map(item => item.id === 'buttons' && scope.updated ? { ...item, name: 'Featured button' } : item);
  const open = choice && choices.some(item => item.id === choice) ? choice : null;
  return <div className="studio-quick-style"><p className="studio-hint">Small changes, your own direction. Pick one detail to work on.</p>
    {onChangeTemplate && <p className="studio-quick-template"><button type="button" onClick={onChangeTemplate}>Change template</button></p>}
    <div className="studio-quick-grid">{choices.map(item => <button key={item.id} type="button" aria-expanded={open === item.id} aria-controls={open === item.id ? 'quick-style-chooser' : undefined} onClick={() => setChoice(open === item.id ? null : item.id)}>
      <span className={`quick-choice-sample quick-sample-${item.sample}`} aria-hidden="true">{item.sample === 'palette' ? <><i style={{ background: theme.bgColor }} /><i style={{ background: theme.accentColor }} /><i style={{ background: theme.titleColor }} /></> : item.sample === 'layout' ? <><i /><i /><i /></> : item.sample === 'button' ? <i style={getButtonInlineStyle(theme)}>{scope.updated ? 'Featured' : 'Your link'}</i> : item.sample}</span><strong>{item.name}</strong></button>)}</div>
    {open && <div id="quick-style-chooser" className="studio-quick-chooser"><div className="studio-section-heading"><h3>{choices.find(item => item.id === open)?.name}</h3><button type="button" onClick={() => setChoice(null)}>Close</button></div>
      {open === 'colors' && <><p className="studio-hint">Three palettes to suit your template. Your images and background type stay as you set them.</p><div className="studio-palette-options">{palettes.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span aria-hidden="true">{[item.patch.bgColor, item.patch.accentColor, item.patch.titleColor].map((color, index) => <i key={index} style={{ background: color }} />)}</span><strong>{item.name}</strong></button>)}</div></>}
      {open === 'fonts' && <div className="studio-font-pairs">{fontPairs.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.titleFontFamily)?.cssFamily }}>Your own point of view.</span><small style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.fontFamily)?.cssFamily }}>A little about you. A place for your work.</small><strong>{item.name}</strong></button>)}</div>}
      {open === 'layout' && <LayoutControls theme={theme} onChange={onChange} />}
      {open === 'buttons' && <><p className="studio-hint">{scope.updated ? 'Styles your featured link and sign-up buttons. Other links follow your template.' : 'How your link buttons look.'}</p><div className="studio-button-choices">{(['fill', 'outline', 'soft-shadow'] as const).map(buttonStyle => <button type="button" key={buttonStyle} aria-pressed={theme.buttonStyle === buttonStyle} onClick={() => onChange({ buttonStyle })}><span style={getButtonInlineStyle({ ...theme, buttonStyle })}>{scope.updated ? 'Featured link' : 'Your next destination'}</span><strong>{buttonStyle === 'fill' ? 'Solid' : buttonStyle === 'outline' ? 'Outline' : 'Soft shadow'}</strong></button>)}</div></>}
    </div>}
  </div>;
}
