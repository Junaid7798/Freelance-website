import { useEffect, useState, type KeyboardEvent, type ReactElement } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react/dist/csr/ArrowsClockwise';
import { Play } from '@phosphor-icons/react/dist/csr/Play';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Shuffle } from '@phosphor-icons/react/dist/csr/Shuffle';
import { X } from '@phosphor-icons/react/dist/csr/X';
import type { ThemeConfig } from '@/lib/types';
import { MESH_VARIANTS, type MeshMotion, type MeshVariant } from '@/lib/themeTypes';
import { getBackgroundStyle } from '@/lib/themePresets';
import { MESH_DEFAULTS, MESH_MAX_COLORS, MESH_MIN_COLORS, MESH_SCALE_MAX, MESH_SCALE_MIN, MESH_SEED_MAX, parseMeshColors } from '@/lib/meshBackground';
import { MESH_STARTERS, matchesStarter, starterPatch } from '@/lib/meshStarters';
import { hexToHsl, hslToHex, shiftHsl } from '@/lib/color/hsl';
import { normalizePickerHex } from '@/lib/studio/colorInput';
import { fixThemeContrast } from '@/lib/studio/contrast';
import type { ColorTools } from './RandomizeColors';
import { Field } from './Fields';
import { ColorField } from './ThemeControls';
import { slot, type StyleVisible } from './StyleSlot';

export const SETTLE_HINT = 'Settle: the colours drift into place once, over 4 seconds, then stay still. Visitors who ask their device for less motion see it still.';
const VARIANT_NAMES: Record<MeshVariant, string> = { mesh: 'Mesh', blobs: 'Blobs', haze: 'Haze' };
const VARIANT_HINTS: Record<MeshVariant, string> = { mesh: 'Soft overlapping fields', blobs: 'Distinct rounded shapes', haze: 'One quiet wash' };
const MOTIONS: readonly { value: MeshMotion; label: string }[] = [{ value: 'still', label: 'Still' }, { value: 'settle', label: 'Settle' }];

interface Gestures { beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }
export interface MeshControlsProps extends Gestures {
  theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; visible?: StyleVisible; tools?: ColorTools;
  /** Whether link buttons show on this page, for the readability check after picking a palette. */
  linkButtons?: boolean;
}

/** Radio contract for button radios: one tab stop (the checked one), and arrow keys move to the neighbour and pick it. */
export function moveRadio(event: Pick<KeyboardEvent<HTMLElement>, 'key' | 'currentTarget' | 'preventDefault'>): void {
  const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
  if (!step) return;
  const radios = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role=radio]')];
  const at = radios.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  event.preventDefault();
  const next = radios[(at + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

/** The page background drawn as a small tile, so a style or palette is judged by sight rather than by name. */
export function meshChipStyle(theme: ThemeConfig, patch: Partial<ThemeConfig> = {}): ReturnType<typeof getBackgroundStyle> {
  return getBackgroundStyle({ ...theme, bgStyle: 'mesh', ...patch }, { swatch: true });
}

/** Replays the one-time Settle drift in the preview. Does nothing for visitors, and is off when the device asks for less motion. */
export function ReplayButton({ disabled }: { disabled: boolean }): ReactElement {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = (): void => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const replay = (): void => {
    document.querySelectorAll<HTMLElement>('.studio-preview-viewport [data-bg-motion=settle], .studio-preview-column [data-bg-motion=settle]').forEach(element => {
      element.getAnimations().forEach(animation => { animation.cancel(); animation.play(); });
    });
  };
  const off = disabled || reduced;
  return <div className="studio-mesh-replay">
    <button type="button" disabled={off} onClick={replay} aria-describedby={reduced ? 'studio-mesh-replay-note' : undefined}><Play size={16} weight="fill" aria-hidden="true" />Replay</button>
    {reduced && <small id="studio-mesh-replay-note" className="studio-hint">Your device asks for less motion, so the preview stays still.</small>}
  </div>;
}

function stopsOf(theme: ThemeConfig): string[] {
  const stops = parseMeshColors(theme.bgMeshColors);
  return stops.length ? stops : [...MESH_STARTERS[0].colors];
}

/** Everything specific to a Mesh background. Hook-free so the Styles panel and its tests can call it directly. */
export function MeshControls({ theme, onChange, visible, tools, linkButtons, beginAppearanceEdit, endAppearanceEdit }: MeshControlsProps): ReactElement {
  const stops = stopsOf(theme);
  const variant = theme.bgMeshVariant ?? MESH_DEFAULTS.variant;
  const motion = theme.bgMeshMotion ?? 'still';
  const setStops = (next: string[]): void => onChange({ bgMeshColors: next.join(',') });
  const changeStop = (index: number, color: string): void => {
    const hex = normalizePickerHex(color);
    if (hex) setStops(stops.map((stop, position) => position === index ? hex : stop));
  };
  const addStop = (): void => {
    const last = hexToHsl(stops[stops.length - 1]);
    setStops([...stops, last ? hslToHex(shiftHsl(last, 28, 0)) : '#c9d8d2']);
  };
  const removeStop = (index: number): void => { tools?.onRemoveMeshLock?.(index); setStops(stops.filter((_, position) => position !== index)); };
  return <>
    {slot(visible, 'background-mesh-starters', <fieldset className="studio-mesh-group studio-mesh-starters"><legend>Palettes</legend>
      <div className="studio-mesh-grid">{MESH_STARTERS.map(starter => <button type="button" key={starter.id} aria-pressed={matchesStarter(theme, starter)} onClick={() => onChange(fixThemeContrast({ ...theme, ...starterPatch(starter) }, { linkButtons }).theme)}>
        <span className="studio-mesh-chip" aria-hidden="true" style={meshChipStyle(theme, { ...starterPatch(starter) })} /><strong>{starter.name}</strong></button>)}</div>
    </fieldset>)}
    {slot(visible, 'background-mesh-variant', <div className="studio-mesh-group" role="radiogroup" aria-labelledby="studio-mesh-style-label" onKeyDown={moveRadio}><p id="studio-mesh-style-label" className="studio-style-subhead">Style</p>
      <div className="studio-mesh-variants">{MESH_VARIANTS.map(item => <button type="button" role="radio" key={item} aria-checked={variant === item} tabIndex={variant === item ? 0 : -1} onClick={() => onChange({ bgMeshVariant: item })}>
        <span className="studio-mesh-chip" aria-hidden="true" style={meshChipStyle(theme, { bgMeshColors: stops.join(','), bgMeshVariant: item })} /><strong>{VARIANT_NAMES[item]}</strong><small>{VARIANT_HINTS[item]}</small></button>)}</div>
    </div>)}
    {slot(visible, 'background-mesh-colors', <fieldset className="studio-mesh-group"><legend>Colours</legend>
      <div className="studio-mesh-stops">{stops.map((stop, index) => <div className="studio-mesh-stop" key={index}>
        <ColorField beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} label={`Mesh colour ${index + 1}`} value={stop} fallback="#c9d8d2" onChange={color => changeStop(index, color)}
          lock={tools ? { locked: Boolean(tools.locks.mesh?.[index]), onToggle: () => tools.onToggleMeshLock(index) } : undefined} />
        {stops.length > MESH_MIN_COLORS && <button type="button" className="studio-mesh-remove" aria-label={`Remove mesh colour ${index + 1}`} onClick={() => removeStop(index)}><X size={16} aria-hidden="true" /></button>}
      </div>)}</div>
      <div className="studio-mesh-actions">
        {stops.length < MESH_MAX_COLORS && <button type="button" onClick={addStop}><Plus size={16} aria-hidden="true" />Add colour</button>}
        {tools && <button type="button" onClick={tools.onRandomize}><Shuffle size={16} aria-hidden="true" />Randomise colours</button>}
      </div>
      {tools && <p className="studio-hint">Lock a colour to keep it when you randomise. Text colours adjust to stay readable.</p>}
    </fieldset>)}
    {slot(visible, 'background-mesh-motion', <div className="studio-mesh-group" role="radiogroup" aria-labelledby="studio-mesh-motion-label" onKeyDown={moveRadio}><p id="studio-mesh-motion-label" className="studio-style-subhead">Motion</p>
      <div className="studio-mesh-motion">{MOTIONS.map(item => <button type="button" role="radio" key={item.value} aria-checked={motion === item.value} tabIndex={motion === item.value ? 0 : -1} onClick={() => onChange({ bgMeshMotion: item.value })}>{item.label}</button>)}
        <ReplayButton disabled={motion !== 'settle'} /></div>
      <p className="studio-hint">{SETTLE_HINT}</p>
    </div>)}
  </>;
}

/** Advanced mesh controls: size, strength and a new arrangement. */
export function MeshAdvancedControls({ theme, onChange, visible, beginAppearanceEdit, endAppearanceEdit }: MeshControlsProps): ReactElement {
  const scale = theme.bgMeshScale ?? MESH_DEFAULTS.scale;
  const intensity = theme.bgMeshIntensity ?? MESH_DEFAULTS.intensity;
  const gesture = { onFocus: beginAppearanceEdit, onBlur: endAppearanceEdit, onPointerDown: beginAppearanceEdit, onPointerUp: endAppearanceEdit, onPointerCancel: endAppearanceEdit, onKeyDown: beginAppearanceEdit, onKeyUp: endAppearanceEdit };
  return <>
    {slot(visible, 'background-mesh-scale', <Field label={`Size · ${scale.toFixed(1)}x`} type="range" {...gesture} min={String(MESH_SCALE_MIN)} max={String(MESH_SCALE_MAX)} step="0.1" value={scale} onChange={value => onChange({ bgMeshScale: Number(value) })} />)}
    {slot(visible, 'background-mesh-intensity', <Field label={`Strength · ${Math.round(intensity * 100)}%`} type="range" {...gesture} min="0" max="1" step="0.05" value={intensity} onChange={value => onChange({ bgMeshIntensity: Number(value) })} />)}
    {slot(visible, 'background-mesh-seed', <div className="studio-mesh-seed"><button type="button" onClick={() => onChange({ bgMeshSeed: Math.floor(Math.random() * (MESH_SEED_MAX + 1)) })}><ArrowsClockwise size={16} aria-hidden="true" />New arrangement</button>
      <small className="studio-hint">Same colours, shapes in new places.</small></div>)}
  </>;
}
