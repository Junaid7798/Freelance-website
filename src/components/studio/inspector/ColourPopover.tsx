import { useState, type ReactElement } from 'react';
import { Eyedropper } from '@phosphor-icons/react/dist/csr/Eyedropper';
import type { ThemeConfig } from '@/lib/types';
import { formatHsl, formatRgb, hexFromHslBoxes, hexFromRgbBoxes, hslParts, parseColorCode, rgbParts } from '@/lib/studio/colorCodes';
import { formatRatio } from '@/lib/studio/colorContrast';
import { colourRole, fixRoleContrast, pageColours, roleContrast, roleStart, type RoleKey } from '@/lib/studio/colourRoles';
import { ColourArea } from './ColourArea';

type Format = 'hex' | 'rgb' | 'hsl';
const FORMATS: readonly { id: Format; label: string }[] = [{ id: 'hex', label: 'Hex' }, { id: 'rgb', label: 'RGB' }, { id: 'hsl', label: 'HSL' }];
const BOXES: Record<Exclude<Format, 'hex'>, readonly { name: string; label: string; max: number }[]> = {
  rgb: [{ name: 'r', label: 'Red', max: 255 }, { name: 'g', label: 'Green', max: 255 }, { name: 'b', label: 'Blue', max: 255 }],
  hsl: [{ name: 'h', label: 'Hue', max: 360 }, { name: 's', label: 'Saturation', max: 100 }, { name: 'l', label: 'Lightness', max: 100 }],
};
const BOX_ERROR = { rgb: 'Use whole numbers from 0 to 255. Your last good colour is kept.', hsl: 'Hue is 0 to 360; saturation and lightness are 0 to 100. Your last good colour is kept.' } as const;

interface EyeDropperApi { open: () => Promise<{ sRGBHex: string }> }

interface Props {
  roleKey: RoleKey;
  theme: ThemeConfig;
  recent: readonly string[];
  /** One call = one colour committed. The parent decides how it reaches the theme (and the undo history). */
  onCommit: (hex: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

interface Draft { field: string; text: string }

function Swatches({ title, colours, onPick }: { title: string; colours: readonly string[]; onPick: (hex: string) => void }): ReactElement | null {
  if (!colours.length) return null;
  return <div className="studio-colour-group">
    <h4>{title}</h4>
    <ul className="studio-colour-swatches">{colours.map(colour => <li key={colour}>
      <button type="button" className="studio-colour-swatch" aria-label={`Use ${colour}`} title={colour} style={{ background: colour }} onClick={() => onPick(colour)} />
    </li>)}</ul>
  </div>;
}

/** What goes inside the popover: the area, the typed codes, the screen picker, the contrast check and the colours to reuse. */
export function ColourPopover({ roleKey = 'bgColor', theme = {}, recent = [], onCommit = () => undefined, onStart, onEnd }: Props): ReactElement {
  const role = colourRole(roleKey);
  const hex = roleStart(theme, roleKey);
  const [format, setFormat] = useState<Format>('hex');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState('');
  // Only browsers that ship the EyeDropper API show its button. The popover mounts after a tap, never on the server, so this is safe to read.
  const canPick = typeof window !== 'undefined' && 'EyeDropper' in window;

  const typing = (field: string): string | null => draft && draft.field === field ? draft.text : null;
  const commit = (next: string): void => { setMessage(''); if (next !== hex) onCommit(next); };
  const show = (field: string, shown: string): string => typing(field) ?? shown;

  const rgb = rgbParts(hex);
  const hsl = hslParts(hex);
  const values: Record<string, string> = { r: String(rgb.r), g: String(rgb.g), b: String(rgb.b), h: String(hsl.h), s: String(hsl.s), l: String(hsl.l) };
  const hexBad = draft?.field === 'hex' && parseColorCode(draft.text) === null;
  const boxFields = format === 'hex' ? [] : BOXES[format];
  const boxHex = (field: string, text: string): string | null => {
    const pick = (name: string): string => name === field ? text : values[name];
    return format === 'rgb' ? hexFromRgbBoxes(pick('r'), pick('g'), pick('b')) : hexFromHslBoxes(pick('h'), pick('s'), pick('l'));
  };
  const boxBad = draft !== null && boxFields.some(box => box.name === draft.field) && boxHex(draft.field, draft.text) === null;

  const typeHex = (text: string): void => { setDraft({ field: 'hex', text }); const parsed = parseColorCode(text); if (parsed) commit(parsed); };
  const typeBox = (field: string, text: string): void => { setDraft({ field, text }); const parsed = boxHex(field, text); if (parsed) commit(parsed); };

  const pickFromScreen = async (): Promise<void> => {
    try {
      const Api = (window as unknown as { EyeDropper: new () => EyeDropperApi }).EyeDropper;
      const result = await new Api().open();
      const picked = parseColorCode(result.sRGBHex);
      if (picked) commit(picked);
    } catch { /* The picker was closed without choosing. */ }
  };

  const contrast = roleContrast(theme, roleKey, hex);
  const fix = (): void => {
    const result = fixRoleContrast(theme, roleKey, hex);
    if (result.status === 'fixed') {
      const after = roleContrast(theme, roleKey, result.color);
      commit(result.color);
      setMessage(`Lightness adjusted${'ratio' in after ? ` to ${formatRatio(after.ratio)}` : ''}. Undo is available.`);
    } else if (result.status === 'passes') setMessage('This colour already reads well.');
    else setMessage('Lightness alone cannot make this readable. Try another colour, or change the colour it sits on.');
  };

  const onPage = pageColours(theme).filter(colour => colour !== hex);
  const gesture = { onFocus: onStart, onBlur: () => { setDraft(null); onEnd?.(); } };
  return <div className="studio-colour-body">
    <div className="studio-colour-head">
      <i aria-hidden="true" className="studio-colour-now" style={{ background: hex }} />
      <h3>{role.label} colour</h3>
      <button type="button" className="studio-colour-done" popoverTarget={`studio-colour-pop-${roleKey}`} popoverTargetAction="hide">Done</button>
    </div>
    <ColourArea hex={hex} label={role.label} onChange={commit} onStart={onStart} onEnd={onEnd} />
    <div className="studio-colour-modes">
      <div className="studio-colour-formats" role="group" aria-label="Colour code type">
        {FORMATS.map(item => <button key={item.id} type="button" aria-pressed={format === item.id} onClick={() => { setFormat(item.id); setDraft(null); }}>{item.label}</button>)}
      </div>
      {canPick && <button type="button" className="studio-colour-eyedropper" aria-label="Pick a colour from the screen" title="Pick from screen" onClick={() => void pickFromScreen()}><Eyedropper size={20} aria-hidden="true" /></button>}
    </div>
    {format === 'hex'
      ? <label className="studio-colour-code"><span>Colour code</span>
        <input {...gesture} value={show('hex', hex)} aria-label={`${role.label} colour code`} aria-invalid={hexBad || undefined} aria-describedby={hexBad ? 'studio-colour-error' : undefined}
          placeholder="#1a2b3c" maxLength={60} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={event => typeHex(event.target.value)} /></label>
      : <div className="studio-colour-boxes">{boxFields.map(box => <label key={box.name} className="studio-colour-code"><span>{box.label}</span>
        <input {...gesture} value={show(box.name, values[box.name])} aria-label={`${role.label} ${box.label.toLowerCase()}, 0 to ${box.max}`} aria-invalid={boxBad && draft?.field === box.name || undefined}
          aria-describedby={boxBad ? 'studio-colour-error' : undefined} inputMode="numeric" maxLength={3} autoComplete="off" spellCheck={false} onChange={event => typeBox(box.name, event.target.value)} /></label>)}</div>}
    {(hexBad || boxBad) && <small id="studio-colour-error" className="studio-error" role="alert">{hexBad ? 'Use a colour like #1a2b3c, rgb(26, 43, 60) or hsl(210, 40%, 18%). Your last good colour is kept.' : BOX_ERROR[format as 'rgb' | 'hsl']}</small>}
    <small className="studio-colour-formatted">{formatRgb(hex)} · {formatHsl(hex)}</small>
    <div className="studio-colour-contrast" data-pass={'pass' in contrast ? String(contrast.pass) : undefined}>
      {'note' in contrast
        ? <p>{contrast.note}</p>
        : <>
          <p><strong className="studio-contrast-badge">{formatRatio(contrast.ratio)} · {contrast.grade}</strong> <span>against {contrast.against.toLowerCase()}. {contrast.pass ? 'Easy to read.' : `Needs ${contrast.required}:1.`}</span></p>
          {!contrast.pass && <button type="button" className="studio-colour-fix" onClick={fix}>Fix for me</button>}
        </>}
      <p className="studio-colour-message" role="status">{message}</p>
    </div>
    <Swatches title="Recent" colours={recent.filter(colour => colour !== hex)} onPick={commit} />
    <Swatches title="On this page" colours={onPage} onPick={commit} />
  </div>;
}
