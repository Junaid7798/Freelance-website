import { useState, type CSSProperties, type KeyboardEvent, type ReactElement } from 'react';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import type { BgStyle } from '@/lib/themeTypes';
import { ThemeConfig } from '@/lib/types';
import { GRADIENT_PRESETS } from '@/lib/themePresets';
import { safeCssImageUrl } from '@/lib/urlSafety';
import { startMesh } from '@/lib/meshStarters';
import { parseThemeGradient } from '@/lib/studio/colorInput';
import { nextRadioIndex } from '@/lib/studio/layoutOptions';
import { BG_BLUR_MAX, BG_OVERLAY_DEFAULT, BG_OVERLAY_MAX } from '@/lib/validation/theme';
import { Field, Select } from './Fields';
import { ColorField } from './ThemeControls';
import { ImageUpload } from './ImageUpload';
import { slot, type StyleVisible } from './StyleSlot';
import { MeshAdvancedControls, MeshControls, meshChipStyle } from './MeshControls';
import type { ColorTools } from './RandomizeColors';
import { mixHex, thumbPalette } from './inspector/LayoutThumbs';
import { focusStyleControl } from './inspector/reveal';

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

interface TypeTile { value: BgStyle; label: string }
const TYPE_TILES: readonly TypeTile[] = [{ value: 'solid', label: 'Solid' }, { value: 'gradient', label: 'Gradient' }, { value: 'image', label: 'Image' }, { value: 'blur', label: 'Blur' }, { value: 'mesh', label: 'Mesh' }];

const HEX = /^#[0-9a-f]{6}$/i;

/** A gentle two-stop gradient from the page's background towards its accent: what the Gradient choice starts from, so its tile matches the page it gives. */
export function paletteGradient(theme: ThemeConfig): string {
  const bg = theme.bgColor && HEX.test(theme.bgColor) ? theme.bgColor : '#101114';
  const accent = theme.accentColor && HEX.test(theme.accentColor) ? theme.accentColor : mixHex(bg, '#ffffff', 0.5);
  return `linear-gradient(135deg, ${bg}, ${mixHex(bg, accent, 0.4)})`;
}

/** Four soft stops tinted from the page's palette, for the Mesh tile until the page has a mesh of its own. */
function paletteMesh(theme: ThemeConfig): string {
  const bg = theme.bgColor && HEX.test(theme.bgColor) ? theme.bgColor : '#101114';
  const accent = theme.accentColor && HEX.test(theme.accentColor) ? theme.accentColor : mixHex(bg, '#ffffff', 0.5);
  const ink = theme.titleColor && HEX.test(theme.titleColor) ? theme.titleColor : accent;
  return [mixHex(bg, accent, 0.45), mixHex(bg, ink, 0.18), mixHex(bg, accent, 0.25), mixHex(bg, ink, 0.3)].join(',');
}

function tileStyle(theme: ThemeConfig, value: BgStyle): CSSProperties {
  switch (value) {
    case 'solid': return { background: theme.bgColor || '#101114' };
    case 'gradient': return { background: theme.bgGradient || paletteGradient(theme) };
    case 'image':
    case 'blur': {
      const image = safeCssImageUrl(theme.bgImageUrl);
      return image ? { backgroundImage: `url("${image}")`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: theme.bgColor || '#101114' } : thumbPalette(theme);
    }
    case 'mesh': return meshChipStyle(theme, theme.bgMeshColors ? {} : { bgMeshColors: paletteMesh(theme), bgColor: theme.bgColor || '#101114' });
  }
}

/** Image and Blur are built on a picture; until the page has one, choosing them leads to the upload. */
function needsBackgroundImage(theme: ThemeConfig, value: BgStyle): boolean {
  return (value === 'image' || value === 'blur') && !safeCssImageUrl(theme.bgImageUrl);
}

/** The upload only exists once Image or Blur is the chosen type, so focus waits for the page to draw it. */
function addBackgroundImage(): void {
  window.requestAnimationFrame(() => { focusStyleControl('background-image'); });
}

/**
 * Five visual choices in place of a drop-down. Only the chosen tile is in the tab order; arrow keys, Home and End move the choice and the focus together.
 * Space or Enter also picks the focused tile. Hook-free, called as a function.
 */
function BackgroundTypeTiles({ theme, style, onPick, onAddImage = addBackgroundImage }: { theme: ThemeConfig; style: BgStyle; onPick: (value: BgStyle) => void; onAddImage?: () => void }): ReactElement {
  const checked = Math.max(TYPE_TILES.findIndex(tile => tile.value === style), 0);
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    const at = TYPE_TILES.findIndex(tile => tile.value === (event.target as HTMLElement).dataset?.bgType);
    const to = nextRadioIndex(event.key, at, TYPE_TILES.length);
    if (to === null) return;
    event.preventDefault();
    onPick(TYPE_TILES[to].value);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[to]?.focus();
  };
  // Activating a tile that has no picture yet also takes the creator to the upload. Arrow keys only choose, so they keep their place in the group.
  const activate = (value: BgStyle): void => { onPick(value); if (needsBackgroundImage(theme, value)) onAddImage(); };
  return <div className="studio-bg-types" role="radiogroup" aria-label="Background type" onKeyDown={move}>
    {TYPE_TILES.map((tile, index) => {
      const empty = needsBackgroundImage(theme, tile.value);
      return <button type="button" role="radio" key={tile.value} aria-checked={style === tile.value} tabIndex={index === checked ? 0 : -1} data-bg-type={tile.value} onClick={() => activate(tile.value)}>
        <span className="studio-bg-tile-art" aria-hidden="true" data-placeholder={empty ? 'true' : undefined} style={tileStyle(theme, tile.value)}>
          {empty && <Plus size={18} weight="bold" />}{tile.value === 'blur' && <i />}</span><strong>{tile.label}</strong></button>;
    })}
  </div>;
}

interface BackgroundControlsProps {
  theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void; visible?: StyleVisible;
  /** Whether link buttons show on this page, for the readability check that follows choosing Mesh. */
  linkButtons?: boolean; tools?: ColorTools; onOpenColors?: () => void;
  /** Runs when Image or Blur is activated with no background picture yet. Defaults to focusing the Background image upload. */
  onAddImage?: () => void;
}

export function BackgroundControls({ theme, onChange, beginAppearanceEdit, endAppearanceEdit, visible, linkButtons, tools, onOpenColors, onAddImage }: BackgroundControlsProps): ReactElement {
  const change = (patch: Partial<ThemeConfig>): void => onChange({ ...patch, bgFromBrand: undefined });
  const style = theme.bgStyle || 'solid';
  const overlay = Math.min(BG_OVERLAY_MAX, theme.bgOverlayOpacity ?? BG_OVERLAY_DEFAULT);
  const blur = Math.min(BG_BLUR_MAX, theme.bgBlur ?? 12);
  const gesture = { onFocus: beginAppearanceEdit, onBlur: endAppearanceEdit, onPointerDown: beginAppearanceEdit, onPointerUp: endAppearanceEdit, onPointerCancel: endAppearanceEdit, onKeyDown: beginAppearanceEdit, onKeyUp: endAppearanceEdit };
  // Choosing Mesh gives it a starting palette and checks readability in the same single change.
  const pick = (value: BgStyle): void => {
    if (value === style) return;
    if (value === 'mesh') onChange({ ...startMesh(theme, { linkButtons }), bgFromBrand: undefined });
    else if (value === 'gradient' && !theme.bgGradient) change({ bgStyle: value, bgGradient: paletteGradient(theme) });
    else change({ bgStyle: value });
  };
  const meshProps = { theme, onChange: change, visible, tools, linkButtons, beginAppearanceEdit, endAppearanceEdit };
  return <>
    {slot(visible, 'background-type', BackgroundTypeTiles({ theme, style, onPick: pick, onAddImage }))}
    {style === 'solid' ? !visible || visible('background-type') ? <p className="studio-hint studio-bg-solid-hint">Change the background colour under Colours.{onOpenColors && <> <button type="button" className="studio-link-button" onClick={onOpenColors}>Open Colours</button></>}</p> : null : null}
    {style === 'mesh' && <MeshControls {...meshProps} />}
    {style !== 'solid' && slot(visible, 'background-color', <ColorField beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} label={style === 'image' || style === 'blur' ? 'Colour behind the image' : style === 'mesh' ? 'Base colour behind the mesh' : 'Fallback colour'} value={theme.bgColor} fallback="#101114" onChange={bgColor => change({ bgColor })} />)}
    {style === 'gradient' && <>
      {slot(visible, 'background-gradient-presets', <div className="studio-gradient-grid">{GRADIENT_PRESETS.map(preset => <button type="button" key={preset.id} aria-label={`Use ${preset.name} gradient`} aria-pressed={theme.bgGradient === preset.css} style={{ background: preset.css }} onClick={() => change({ bgGradient: preset.css })}><span>{preset.name}</span></button>)}</div>)}
      {slot(visible, 'background-gradient', <GradientField value={theme.bgGradient || paletteGradient(theme)} onChange={bgGradient => change({ bgGradient })} onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} />)}
    </>}
    {(style === 'image' || style === 'blur') && <>
      {slot(visible, 'background-image', <ImageUpload label="Background image" value={theme.bgImageUrl || ''} onChange={bgImageUrl => change({ bgImageUrl })} />)}
      {slot(visible, 'background-position', <Select label="Image focal point" value={theme.bgPosition || 'center center'} options={[{ value: 'center top', label: 'Top' }, { value: 'center center', label: 'Center' }, { value: 'center bottom', label: 'Bottom' }, { value: 'left center', label: 'Left' }, { value: 'right center', label: 'Right' }]} onChange={bgPosition => change({ bgPosition })} />)}
      {slot(visible, 'background-overlay', <Field label={`Dark overlay · ${Math.round(overlay * 100)}%`} type="range" {...gesture} min="0" max={String(BG_OVERLAY_MAX)} step="0.05" value={overlay} onChange={value => change({ bgOverlayOpacity: Number(value) })} />)}
      {style === 'blur' && slot(visible, 'background-blur', <Field label={`Blur · ${blur}px`} type="range" {...gesture} min="0" max={String(BG_BLUR_MAX)} step="1" value={blur} onChange={value => change({ bgBlur: Number(value) })} />)}
    </>}
    {style === 'mesh' && <MeshAdvancedControls {...meshProps} />}
  </>;
}
