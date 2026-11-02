import { useState, type ReactElement } from 'react';
import { Eyedropper } from '@phosphor-icons/react/dist/csr/Eyedropper';
import type { ThemeConfig } from '@/lib/types';
import { formatHsl, formatRgb, hexFromHslBoxes, hexFromRgbBoxes, hslParts, parseColorCode, rgbParts } from '@/lib/studio/colorCodes';
import { contrastBetween, contrastGrade, fixForContrast, formatRatio } from '@/lib/studio/colorContrast';
import { colourRole, pageColours, roleCheck, roleColour, roleContrast, roleStart, type ColourField, type RoleKey } from '@/lib/studio/colourRoles';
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
  /** Steps the theme back one change. Offered right after Fix for me, which says it can be undone. */
  onUndo?: () => void;
}

/** Fix for me aims a little above the minimum, so the result is comfortably readable rather than exactly on the line. */
const FIX_MARGIN = 0.3;

/** The page colour fields, named for the swatch labels. */
const FIELD_NAMES: Partial<Record<ColourField, string>> = {
  bgColor: 'Background', titleColor: 'Title', bioColor: 'Text', accentColor: 'Accent', buttonColor: 'Button', buttonTextColor: 'Button text',
  buttonBorderColor: 'Button border', socialIconColor: 'Icon', avatarBorderColor: 'Photo border',
};

/** One reading of the colour: the text colour it carries (Background only), the ratio, and what it is read against (the other roles). */
interface ContrastRow { label: string | null; against: string | null; ratio: number; grade: string; pass: boolean; required: number }

interface Draft { field: string; text: string }

function Swatches({ title, colours, onPick, names = {} }: { title: string; colours: readonly string[]; onPick: (hex: string) => void; names?: Record<string, string> }): ReactElement | null {
  if (!colours.length) return null;
  return <div className="studio-colour-group">
    <h4>{title}</h4>
    <ul className="studio-colour-swatches">{colours.map(colour => {
      const label = names[colour] ? `${colour} (${names[colour]})` : colour;
      return <li key={colour}>
        <button type="button" className="studio-colour-swatch" aria-label={`Use ${label}`} title={label} style={{ background: colour }} onClick={() => onPick(colour)} />
      </li>;
    })}</ul>
  </div>;
}

/**
 * How this colour reads, one row per thing it is judged against. A Background is read by the Title and by the Text that sit on it, and
 * each can pass or fail alone, so they get a row each instead of one blended verdict.
 */
function contrastRows(theme: ThemeConfig, roleKey: RoleKey, hex: string): ContrastRow[] | { note: string } {
  if (roleKey === 'bgColor') {
    const result = roleCheck(theme, roleKey);
    if (result.kind === 'note') return { note: result.message };
    const rows = (['titleColor', 'bioColor'] as const).flatMap((key): ContrastRow[] => {
      const colour = roleColour(theme, key);
      if (!colour) return [];
      const ratio = contrastBetween(hex, colour);
      return [{ label: colourRole(key).label, against: null, ratio, grade: contrastGrade(ratio), pass: ratio >= result.check.required, required: result.check.required }];
    });
    return rows.length ? rows : { note: 'Set a title or text colour to check readability against this background.' };
  }
  const single = roleContrast(theme, roleKey, hex);
  if ('note' in single) return single;
  return [{ label: null, against: single.against, ratio: single.ratio, grade: single.grade, pass: single.pass, required: single.required }];
}

/** What goes inside the popover: the title with the contrast check pinned under it (always in view), then the area, the typed codes, the screen picker and the colours to reuse. */
export function ColourPopover({ roleKey = 'bgColor', theme = {}, recent = [], onCommit = () => undefined, onStart, onEnd, onUndo }: Props): ReactElement {
  const role = colourRole(roleKey);
  const hex = roleStart(theme, roleKey);
  const [format, setFormat] = useState<Format>('hex');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState('');
  /** True right after Fix for me, while the Undo button beside the message still has something to undo. */
  const [undoable, setUndoable] = useState(false);
  // Only browsers that ship the EyeDropper API show its button. The popover mounts after a tap, never on the server, so this is safe to read.
  const canPick = typeof window !== 'undefined' && 'EyeDropper' in window;

  const typing = (field: string): string | null => draft && draft.field === field ? draft.text : null;
  const commit = (next: string): void => { setMessage(''); setUndoable(false); if (next !== hex) onCommit(next); };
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

  const contrast = contrastRows(theme, roleKey, hex);
  const failing = Array.isArray(contrast) && contrast.some(row => !row.pass);
  const cannot = 'Lightness alone cannot make this readable. Try another colour, or change the colour it sits on.';
  const fix = (): void => {
    const check = roleCheck(theme, roleKey);
    if (check.kind !== 'check') { setMessage(cannot); return; }
    const { behind, required } = check.check;
    // Aim a little above the line; if that is out of reach by lightness alone, settle for reaching the line itself.
    let result = fixForContrast(hex, behind, required + FIX_MARGIN);
    if (result.status === 'impossible') result = fixForContrast(hex, behind, required);
    if (result.status === 'fixed') {
      const after = roleContrast(theme, roleKey, result.color);
      commit(result.color);
      setMessage(`Lightness adjusted${'ratio' in after ? ` to ${formatRatio(after.ratio)}` : ''}.`);
      setUndoable(true);
    } else if (result.status === 'passes') setMessage('This colour already reads well.');
    else setMessage(cannot);
  };
  const undo = (): void => { onUndo?.(); setUndoable(false); setMessage('Change undone.'); };

  const onPage = pageColours(theme).filter(colour => colour !== hex);
  // A colour used by two fields lists both: the swatch label says where it already appears.
  const names: Record<string, string> = {};
  for (const [field, name] of Object.entries(FIELD_NAMES)) {
    const colour = roleColour(theme, field as ColourField);
    if (colour && name) names[colour] = names[colour] ? `${names[colour]}, ${name}` : name;
  }
  const gesture = { onFocus: onStart, onBlur: () => { setDraft(null); onEnd?.(); } };
  return <div className="studio-colour-body">
    <div className="studio-colour-pinned">
      <div className="studio-colour-head">
        <i aria-hidden="true" className="studio-colour-now" style={{ background: hex }} />
        <h3>{role.label} colour</h3>
        <button type="button" className="studio-colour-done" popoverTarget={`studio-colour-pop-${roleKey}`} popoverTargetAction="hide">Done</button>
      </div>
      <div className="studio-colour-contrast" data-pass={Array.isArray(contrast) ? String(!failing) : undefined}>
        {Array.isArray(contrast)
          ? <>
            <ul className="studio-contrast-rows">{contrast.map(row => <li key={row.label ?? 'role'} data-pass={String(row.pass)}>
              {row.label && <b>{row.label}</b>}
              <strong className="studio-contrast-badge">{formatRatio(row.ratio)} · {row.grade}</strong>
              <span>{row.against ? `Against ${row.against.toLowerCase()}. ` : ''}{row.pass ? 'Easy to read.' : `Needs ${row.required}:1.`}</span>
            </li>)}</ul>
            {failing && <button type="button" className="studio-colour-fix" onClick={fix}>Fix for me</button>}
          </>
          : <p>{contrast.note}</p>}
        <p className="studio-colour-message" role="status">{message}{undoable && onUndo && <> <button type="button" className="studio-colour-undo" onClick={undo}>Undo</button></>}</p>
      </div>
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
    <Swatches title="Recent" colours={recent.filter(colour => colour !== hex)} onPick={commit} />
    <Swatches title="On this page" colours={onPage} onPick={commit} names={names} />
  </div>;
}
