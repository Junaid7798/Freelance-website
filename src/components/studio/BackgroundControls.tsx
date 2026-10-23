import { ReactElement } from 'react';
import { ThemeConfig } from '@/lib/types';
import { GRADIENT_PRESETS } from '@/lib/themePresets';
import { Field, Select } from './Fields';
import { ColorField } from './ThemeControls';
import { ImageUpload } from './ImageUpload';

export function BackgroundControls({ theme, onChange, beginAppearanceEdit, endAppearanceEdit }: { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }): ReactElement {
  const change = (patch: Partial<ThemeConfig>): void => onChange({ ...patch, bgFromBrand: undefined });
  const style = theme.bgStyle || 'solid';
  return <>
    <Select label="Background type" value={style} options={[{ value: 'solid', label: 'Solid color' }, { value: 'gradient', label: 'Gradient' }, { value: 'image', label: 'Image' }, { value: 'blur', label: 'Blurred image' }]} onChange={bgStyle => change({ bgStyle })} />
    <ColorField beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} label="Base color" value={theme.bgColor} fallback="#101114" onChange={bgColor => change({ bgColor })} />
    {style === 'gradient' && <>
      <div className="studio-gradient-grid">{GRADIENT_PRESETS.map(preset => <button type="button" key={preset.id} aria-label={`Use ${preset.name} gradient`} aria-pressed={theme.bgGradient === preset.css} style={{ background: preset.css }} onClick={() => change({ bgGradient: preset.css })}><span>{preset.name}</span></button>)}</div>
      <Field label="Custom CSS gradient" value={theme.bgGradient || GRADIENT_PRESETS[0].css} onChange={bgGradient => change({ bgGradient })} hint="For example: linear-gradient(135deg, #101114, #123c35)" />
    </>}
    {(style === 'image' || style === 'blur') && <>
      <ImageUpload label="Background image" value={theme.bgImageUrl || ''} onChange={bgImageUrl => change({ bgImageUrl })} />
      <Select label="Image focal point" value={theme.bgPosition || 'center center'} options={[{ value: 'center top', label: 'Top' }, { value: 'center center', label: 'Center' }, { value: 'center bottom', label: 'Bottom' }, { value: 'left center', label: 'Left' }, { value: 'right center', label: 'Right' }]} onChange={bgPosition => change({ bgPosition })} />
      <Field label={`Dark overlay · ${Math.round((theme.bgOverlayOpacity ?? 0.3) * 100)}%`} type="range" onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} onPointerDown={beginAppearanceEdit} onPointerUp={endAppearanceEdit} onPointerCancel={endAppearanceEdit} onKeyDown={beginAppearanceEdit} onKeyUp={endAppearanceEdit} min="0" max="1" step="0.05" value={theme.bgOverlayOpacity ?? 0.3} onChange={value => change({ bgOverlayOpacity: Number(value) })} />
      {style === 'blur' && <Field label={`Blur · ${theme.bgBlur ?? 12}px`} type="range" onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} onPointerDown={beginAppearanceEdit} onPointerUp={endAppearanceEdit} onPointerCancel={endAppearanceEdit} onKeyDown={beginAppearanceEdit} onKeyUp={endAppearanceEdit} min="0" max="32" step="1" value={theme.bgBlur ?? 12} onChange={value => change({ bgBlur: Number(value) })} />}
    </>}
  </>;
}
