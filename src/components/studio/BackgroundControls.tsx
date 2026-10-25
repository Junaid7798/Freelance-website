import { useState, type ReactElement } from 'react';
import { ThemeConfig } from '@/lib/types';
import { GRADIENT_PRESETS } from '@/lib/themePresets';
import { parseThemeGradient } from '@/lib/studio/colorInput';
import { BG_BLUR_MAX, BG_OVERLAY_DEFAULT, BG_OVERLAY_MAX } from '@/lib/validation/theme';
import { Field, Select } from './Fields';
import { ColorField } from './ThemeControls';
import { ImageUpload } from './ImageUpload';

/** A typed gradient is saved only once it is complete, so half-typed text never reaches the theme. */
function GradientField({ value, onChange, onFocus, onBlur }: { value: string; onChange: (gradient: string) => void; onFocus?: () => void; onBlur?: () => void }): ReactElement {
  const [draft, setDraft] = useState<{ text: string; from: string } | null>(null);
  const typing = draft && draft.from === value ? draft.text : null;
  const invalid = typing !== null && parseThemeGradient(typing) === null;
  return <Field label="Custom gradient" value={typing ?? value} hint="Advanced: pick a preset above, or paste your own. For example: linear-gradient(135deg, #101114, #123c35)"
    error={invalid ? 'Not a complete gradient yet. Your last good gradient stays until this is valid.' : undefined} onFocus={onFocus}
    onBlur={() => { setDraft(null); onBlur?.(); }}
    onChange={text => { setDraft({ text, from: value }); const parsed = parseThemeGradient(text); if (parsed) onChange(parsed); }} />;
}

export function BackgroundControls({ theme, onChange, beginAppearanceEdit, endAppearanceEdit }: { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }): ReactElement {
  const change = (patch: Partial<ThemeConfig>): void => onChange({ ...patch, bgFromBrand: undefined });
  const style = theme.bgStyle || 'solid';
  const overlay = Math.min(BG_OVERLAY_MAX, theme.bgOverlayOpacity ?? BG_OVERLAY_DEFAULT);
  const blur = Math.min(BG_BLUR_MAX, theme.bgBlur ?? 12);
  const gesture = { onFocus: beginAppearanceEdit, onBlur: endAppearanceEdit, onPointerDown: beginAppearanceEdit, onPointerUp: endAppearanceEdit, onPointerCancel: endAppearanceEdit, onKeyDown: beginAppearanceEdit, onKeyUp: endAppearanceEdit };
  return <>
    <Select label="Background type" value={style} options={[{ value: 'solid', label: 'Solid color' }, { value: 'gradient', label: 'Gradient' }, { value: 'image', label: 'Image' }, { value: 'blur', label: 'Blurred image' }]} onChange={bgStyle => change({ bgStyle })} />
    {style === 'solid' ? <p className="studio-hint">Change the background color under Colors &amp; fonts.</p>
      : <ColorField beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} label={style === 'gradient' ? 'Fallback color' : 'Color behind the image'} value={theme.bgColor} fallback="#101114" onChange={bgColor => change({ bgColor })} />}
    {style === 'gradient' && <>
      <div className="studio-gradient-grid">{GRADIENT_PRESETS.map(preset => <button type="button" key={preset.id} aria-label={`Use ${preset.name} gradient`} aria-pressed={theme.bgGradient === preset.css} style={{ background: preset.css }} onClick={() => change({ bgGradient: preset.css })}><span>{preset.name}</span></button>)}</div>
      <GradientField value={theme.bgGradient || GRADIENT_PRESETS[0].css} onChange={bgGradient => change({ bgGradient })} onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} />
    </>}
    {(style === 'image' || style === 'blur') && <>
      <ImageUpload label="Background image" value={theme.bgImageUrl || ''} onChange={bgImageUrl => change({ bgImageUrl })} />
      <Select label="Image focal point" value={theme.bgPosition || 'center center'} options={[{ value: 'center top', label: 'Top' }, { value: 'center center', label: 'Center' }, { value: 'center bottom', label: 'Bottom' }, { value: 'left center', label: 'Left' }, { value: 'right center', label: 'Right' }]} onChange={bgPosition => change({ bgPosition })} />
      <Field label={`Dark overlay · ${Math.round(overlay * 100)}%`} type="range" {...gesture} min="0" max={String(BG_OVERLAY_MAX)} step="0.05" value={overlay} onChange={value => change({ bgOverlayOpacity: Number(value) })} />
      {style === 'blur' && <Field label={`Blur · ${blur}px`} type="range" {...gesture} min="0" max={String(BG_BLUR_MAX)} step="1" value={blur} onChange={value => change({ bgBlur: Number(value) })} />}
    </>}
  </>;
}
