import { useEffect, useState, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { FONT_OPTIONS, getButtonInlineStyle } from '@/lib/themePresets';
import { recommendedFontPairs, recommendedPalettes, matchesThemePatch, currentTemplate } from '@/lib/studio/quickStyle';
import { Select } from './Fields';
import { getVisualDesignMetadata } from '@/lib/visualDesigns/registry';
import type { VisualDesignDefinition } from '@/lib/visualDesigns/definitions';

type QuickChoice = 'colors' | 'fonts' | 'layout' | 'buttons';
const CHOICES: readonly { id: QuickChoice; name: string; sample: string }[] = [
  { id: 'colors', name: 'Colors', sample: 'palette' }, { id: 'fonts', name: 'Fonts', sample: 'Aa' },
  { id: 'layout', name: 'Layout', sample: 'layout' }, { id: 'buttons', name: 'Buttons', sample: 'button' },
];
const DEFAULT_SHAPES = { 'signal:v1': 'square', 'relief:v1': 'rounded', 'mallow:v1': 'rounded', 'lens:v1': 'pill' } as const;
type ButtonShape = NonNullable<ThemeConfig['buttonShape']>;

function visualPalettePatch(theme: ThemeConfig, palette: VisualDesignDefinition['palettes'][number]): Partial<ThemeConfig> {
  return {
    bgColor: palette.background, bgGradient: theme.bgStyle === 'gradient' ? `linear-gradient(135deg, ${palette.background}, ${palette.accent})` : undefined,
    titleColor: palette.ink, bioColor: palette.ink, accentColor: palette.accent,
    buttonColor: palette.accent, buttonTextColor: '#FFFFFF', buttonBorderColor: undefined,
    socialIconColor: palette.ink, avatarBorderColor: palette.accent,
  };
}

export function QuickStylePanel({ theme, onChange }: { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void }): ReactElement {
  const [choice, setChoice] = useState<QuickChoice | null>(null);
  const [loaded, setLoaded] = useState<{ revision: string; definition: VisualDesignDefinition } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const designRevision = theme.designRevision;
  const visualMetadata = getVisualDesignMetadata(designRevision);
  const visualDefinition = visualMetadata && loaded?.revision === visualMetadata.id ? loaded.definition : null;
  const hasVisualDesign = Boolean(theme.designRevision);
  useEffect(() => {
    const metadata = getVisualDesignMetadata(designRevision);
    if (!metadata) return;
    const revision = metadata.id;
    let active = true;
    void import('@/lib/visualDesigns/definitions').then(module => {
      if (active) {
        const definition = module.getVisualDesignDefinition(revision);
        if (definition) setLoaded({ revision, definition });
        else setLoadError(revision);
      }
    }).catch(() => { if (active) setLoadError(revision); });
    return () => { active = false; };
  }, [designRevision, loadAttempt]);
  if (hasVisualDesign && !visualMetadata) return <p className="studio-notice" role="status">This saved visual style is no longer available. Choose a ready style or an original template to replace it.</p>;
  const templateId = currentTemplate(theme).id ?? 'canvas';
  const palettes = recommendedPalettes(templateId, theme);
  const fontPairs = recommendedFontPairs(templateId, theme);
  const defaultShape = visualMetadata ? DEFAULT_SHAPES[visualMetadata.id] : null;
  const shapes: ButtonShape[] = defaultShape ? Array.from(new Set<ButtonShape>([defaultShape, 'square', 'rounded', 'pill'])) : [];
  const shapeOptions = shapes.map(value => ({ value, label: value === defaultShape ? `System default (${value})` : value[0].toUpperCase() + value.slice(1) }));
  const retryVisualChoices = (): void => { setLoadError(null); setLoadAttempt(value => value + 1); };
  const visualLoadMessage = visualMetadata && loadError === visualMetadata.id
    ? <p className="studio-error" role="alert">Style choices could not load. <button type="button" onClick={retryVisualChoices}>Try again</button></p>
    : <p className="studio-hint" role="status">Loading style choices…</p>;

  return <div className="studio-quick-style"><p className="studio-hint">Small changes, your own direction. Pick one detail to work on.</p>
    <div className="studio-quick-grid">{CHOICES.map(item => <button key={item.id} type="button" aria-expanded={choice === item.id} aria-controls="quick-style-chooser" onClick={() => setChoice(choice === item.id ? null : item.id)}>
      <span className={`quick-choice-sample quick-sample-${item.sample}`} aria-hidden="true">{item.sample === 'palette' ? <><i style={{ background: theme.bgColor }} /><i style={{ background: theme.accentColor }} /><i style={{ background: theme.titleColor }} /></> : item.sample === 'layout' ? <><i /><i /><i /></> : item.sample === 'button' ? <i style={getButtonInlineStyle(theme)}>Your link</i> : item.sample}</span><strong>{item.name}</strong></button>)}</div>
    {choice && <div id="quick-style-chooser" className="studio-quick-chooser"><div className="studio-section-heading"><h3>{CHOICES.find(item => item.id === choice)?.name}</h3><button type="button" onClick={() => setChoice(null)}>Close</button></div>
      {choice === 'colors' && (visualMetadata ? visualDefinition ? <><p className="studio-hint">Three palettes for {visualMetadata.name}. Your images and background type stay as you set them.</p><div className="studio-palette-options">{visualDefinition.palettes.map(item => { const patch = visualPalettePatch(theme, item); return <button type="button" key={item.name} aria-pressed={matchesThemePatch(theme, patch)} onClick={() => onChange(patch)}><span aria-hidden="true">{[item.background, item.accent, item.ink].map((color, index) => <i key={index} style={{ background: color }} />)}</span><strong>{item.name}</strong></button>; })}</div></> : visualLoadMessage : <><p className="studio-hint">Three palettes to suit your template. Your images and background type stay as you set them.</p><div className="studio-palette-options">{palettes.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span aria-hidden="true">{[item.patch.bgColor, item.patch.accentColor, item.patch.titleColor].map((color, index) => <i key={index} style={{ background: color }} />)}</span><strong>{item.name}</strong></button>)}</div></>)}
      {choice === 'fonts' && (visualMetadata ? visualDefinition ? <div className="studio-font-pairs">{visualDefinition.fontPairs.map(item => { const patch = { titleFontFamily: item.title, fontFamily: item.body }; return <button type="button" key={item.name} aria-pressed={matchesThemePatch(theme, patch)} onClick={() => onChange(patch)}><span style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.title)?.cssFamily }}>Your own point of view.</span><small style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.body)?.cssFamily }}>A little about you. A place for your work.</small><strong>{item.name}</strong></button>; })}</div> : visualLoadMessage : <div className="studio-font-pairs">{fontPairs.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}><span style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.titleFontFamily)?.cssFamily }}>Your own point of view.</span><small style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.fontFamily)?.cssFamily }}>A little about you. A place for your work.</small><strong>{item.name}</strong></button>)}</div>)}
      {choice === 'layout' && <>{visualMetadata ? <Select label="Content arrangement" value={visualMetadata.layouts.includes(theme.contentLayout as typeof visualMetadata.layouts[number]) ? theme.contentLayout as typeof visualMetadata.layouts[number] : visualMetadata.defaultLayout} options={visualMetadata.layouts.map(layout => ({ value: layout, label: layout[0].toUpperCase() + layout.slice(1) }))} onChange={contentLayout => onChange({ contentLayout })} /> : <Select label="Content arrangement" value={theme.contentLayout || 'stack'} options={[{ value: 'stack', label: 'Stack' }, { value: 'grid', label: 'Grid' }, { value: 'editorial', label: 'Editorial' }, { value: 'directory', label: 'Directory' }, { value: 'agenda', label: 'Agenda' }]} onChange={contentLayout => onChange({ contentLayout })} />}{!visualMetadata && <><Select label="Content width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} /><Select label="Spacing" value={theme.density || 'comfortable'} options={[{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }]} onChange={density => onChange({ density })} /></>}</>}
      {choice === 'buttons' && (visualMetadata ? <Select label="Button shape" value={theme.buttonShape || defaultShape || 'rounded'} options={shapeOptions} onChange={buttonShape => onChange({ buttonShape })} /> : <div className="studio-button-choices">{(['fill', 'outline', 'soft-shadow'] as const).map(buttonStyle => <button type="button" key={buttonStyle} aria-pressed={theme.buttonStyle === buttonStyle} onClick={() => onChange({ buttonStyle })}><span style={getButtonInlineStyle({ ...theme, buttonStyle })}>Your next destination</span><strong>{buttonStyle === 'fill' ? 'Solid' : buttonStyle === 'outline' ? 'Outline' : 'Soft shadow'}</strong></button>)}</div>)}
    </div>}
  </div>;
}
