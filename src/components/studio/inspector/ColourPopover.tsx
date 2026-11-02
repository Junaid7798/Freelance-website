import { useState, type ReactElement } from 'react';
import { Eyedropper } from '@phosphor-icons/react/dist/csr/Eyedropper';
import type { ThemeConfig } from '@/lib/types';
import { formatHsl, formatRgb, hexFromHslBoxes, hexFromRgbBoxes, hslParts, parseColorCode, rgbParts } from '@/lib/studio/colorCodes';
import { contrastBetween, contrastGrade, fixForContrast, formatRatio } from '@/lib/studio/colorContrast';
import { LINK_LABEL_ON_BUTTON, colourRole, pageColours, roleCheck, roleColour, roleContrast, roleStart, type ColourField, type ColourRole, type RoleKey } from '@/lib/studio/colourRoles';
import { ColourArea } from './ColourArea';

type Format = 'hex' | 'rgb' | 'hsl';
const FORMATS: readonly { id: Format; label: string }[] = [{ id: 'hex', label: 'Hex' }, { id: 'rgb', label: 'RGB' }, { id: 'hsl', label: 'HSL' }];
const BOXES: Record<Exclude<Format, 'hex'>, readonly { name: string; label: string; max: number }[]> = {
  rgb: [{ name: 'r', label: 'Red', max: 255 }, { name: 'g', label: 'Green', max: 255 }, { name: 'b', label: 'Blue', max: 255 }],
  hsl: [{ name: 'h', label: 'Hue', max: 360 }, { name: 's', label: 'Saturation', max: 100 }, { name: 'l', label: 'Lightness', max: 100 }],
};
const BOX_ERROR = { rgb: 'Use whole numbers from 0 to 255. Your last good colour is kept.', hsl: 'Hue is 0 to 360; saturation and lightness are 0 to 100. Your last good colour is kept.' } as const;
const HEX_ERROR = 'Use a colour like #1a2b3c, rgb(26, 43, 60) or hsl(210, 40%, 18%). Your last good colour is kept.';
const CANNOT = 'Lightness alone cannot make this readable. Try another colour, or change the colour it sits on.';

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

function Swatches({ title, colours, onPick, names = {} }: Readonly<{ title: string; colours: readonly string[]; onPick: (hex: string) => void; names?: Record<string, string> }>): ReactElement | null {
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
  const link = roleKey === 'buttonColor';
  return [{ label: link ? LINK_LABEL_ON_BUTTON : null, against: link ? null : single.against, ratio: single.ratio, grade: single.grade, pass: single.pass, required: single.required }];
}

/** Only browsers that ship the EyeDropper API show its button. The popover mounts after a tap, never on the server, so this is safe to read. */
function eyeDropperAvailable(): boolean {
  return typeof window !== 'undefined' && 'EyeDropper' in window;
}

async function pickFromScreen(commit: (hex: string) => void): Promise<void> {
  try {
    const Api = (window as unknown as { EyeDropper: new () => EyeDropperApi }).EyeDropper;
    const result = await new Api().open();
    const picked = parseColorCode(result.sRGBHex);
    if (picked) commit(picked);
  } catch { /* The picker was closed without choosing. */ }
}

/** A colour used by two fields lists both: the swatch label says where it already appears. */
function swatchNames(theme: ThemeConfig): Record<string, string> {
  const names: Record<string, string> = {};
  for (const [field, name] of Object.entries(FIELD_NAMES)) {
    const colour = roleColour(theme, field as ColourField);
    if (colour && name) names[colour] = names[colour] ? `${names[colour]}, ${name}` : name;
  }
  return names;
}

/** What Fix for me does with the current colour: a message, and the new colour when lightness alone could fix it. */
function fixOutcome(theme: ThemeConfig, roleKey: RoleKey, hex: string): { message: string; color?: string } {
  const check = roleCheck(theme, roleKey, hex);
  if (check.kind !== 'check') return { message: CANNOT };
  const { behind, required } = check.check;
  // Aim a little above the line; if that is out of reach by lightness alone, settle for reaching the line itself.
  let result = fixForContrast(hex, behind, required + FIX_MARGIN);
  if (result.status === 'impossible') result = fixForContrast(hex, behind, required);
  if (result.status === 'passes') return { message: 'This colour already reads well.' };
  if (result.status !== 'fixed') return { message: CANNOT };
  const after = roleContrast(theme, roleKey, result.color);
  return { color: result.color, message: `Lightness adjusted${'ratio' in after ? ` to ${formatRatio(after.ratio)}` : ''}.` };
}

/** The status line under the contrast check, and whether its Undo button still has something to undo. */
function useColourFeedback(hex: string, onCommit: (hex: string) => void) {
  const [message, setMessage] = useState('');
  /** True right after Fix for me, while the Undo button beside the message still has something to undo. */
  const [undoable, setUndoable] = useState(false);
  const commit = (next: string): void => { setMessage(''); setUndoable(false); if (next !== hex) onCommit(next); };
  const fix = (theme: ThemeConfig, roleKey: RoleKey): void => {
    const outcome = fixOutcome(theme, roleKey, hex);
    if (outcome.color) commit(outcome.color);
    setMessage(outcome.message);
    if (outcome.color) setUndoable(true);
  };
  const undo = (onUndo: (() => void) | undefined): void => { onUndo?.(); setUndoable(false); setMessage('Change undone.'); };
  return { message, undoable, commit, fix, undo };
}

/** The typed colour codes: which format is showing, the half-typed text, and the numbers the RGB and HSL boxes show. */
function useColourCodes(hex: string, commit: (hex: string) => void, onStart: (() => void) | undefined, onEnd: (() => void) | undefined) {
  const [format, setFormat] = useState<Format>('hex');
  const [draft, setDraft] = useState<Draft | null>(null);
  const rgb = rgbParts(hex);
  const hsl = hslParts(hex);
  const values: Record<string, string> = { r: String(rgb.r), g: String(rgb.g), b: String(rgb.b), h: String(hsl.h), s: String(hsl.s), l: String(hsl.l) };
  const boxFields = format === 'hex' ? [] : BOXES[format];
  const boxHex = (field: string, text: string): string | null => {
    const pick = (name: string): string => name === field ? text : values[name];
    return format === 'rgb' ? hexFromRgbBoxes(pick('r'), pick('g'), pick('b')) : hexFromHslBoxes(pick('h'), pick('s'), pick('l'));
  };
  const typeHex = (text: string): void => { setDraft({ field: 'hex', text }); const parsed = parseColorCode(text); if (parsed) commit(parsed); };
  const typeBox = (field: string, text: string): void => { setDraft({ field, text }); const parsed = boxHex(field, text); if (parsed) commit(parsed); };
  const typing = (field: string): string | null => draft?.field === field ? draft.text : null;
  return {
    format, draft, values, boxFields, typeHex, typeBox,
    hexBad: draft?.field === 'hex' && parseColorCode(draft.text) === null,
    boxBad: draft !== null && boxFields.some(box => box.name === draft.field) && boxHex(draft.field, draft.text) === null,
    show: (field: string, shown: string): string => typing(field) ?? shown,
    chooseFormat: (next: Format): void => { setFormat(next); setDraft(null); },
    gesture: { onFocus: onStart, onBlur: () => { setDraft(null); onEnd?.(); } },
  };
}

type ColourCodes = ReturnType<typeof useColourCodes>;

function hexField(role: ColourRole, hex: string, codes: ColourCodes): ReactElement {
  return <label className="studio-colour-code"><span>Colour code</span>
    <input {...codes.gesture} value={codes.show('hex', hex)} aria-label={`${role.label} colour code`} aria-invalid={codes.hexBad || undefined} aria-describedby={codes.hexBad ? 'studio-colour-error' : undefined}
      placeholder="#1a2b3c" maxLength={60} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={event => codes.typeHex(event.target.value)} /></label>;
}

function boxesField(role: ColourRole, codes: ColourCodes): ReactElement {
  return <div className="studio-colour-boxes">{codes.boxFields.map(box => <label key={box.name} className="studio-colour-code"><span>{box.label}</span>
    <input {...codes.gesture} value={codes.show(box.name, codes.values[box.name])} aria-label={`${role.label} ${box.label.toLowerCase()}, 0 to ${box.max}`} aria-invalid={(codes.boxBad && codes.draft?.field === box.name) || undefined}
      aria-describedby={codes.boxBad ? 'studio-colour-error' : undefined} inputMode="numeric" maxLength={3} autoComplete="off" spellCheck={false} onChange={event => codes.typeBox(box.name, event.target.value)} /></label>)}</div>;
}

function codeError(codes: ColourCodes): ReactElement | null {
  if (!codes.hexBad && !codes.boxBad) return null;
  return <small id="studio-colour-error" className="studio-error" role="alert">{codes.hexBad ? HEX_ERROR : BOX_ERROR[codes.format as 'rgb' | 'hsl']}</small>;
}

function contrastRow(row: ContrastRow): ReactElement {
  return <li key={row.label ?? 'role'} data-pass={String(row.pass)}>
    {row.label && <b>{row.label}</b>}
    <strong className="studio-contrast-badge">{formatRatio(row.ratio)} · {row.grade}</strong>
    <span>{row.against ? `Against ${row.against.toLowerCase()}. ` : ''}{row.pass ? 'Easy to read.' : `Needs ${row.required}:1.`}</span>
  </li>;
}

function contrastBody(contrast: ContrastRow[] | { note: string }, failing: boolean, onFix: () => void): ReactElement {
  if (!Array.isArray(contrast)) return <p>{contrast.note}</p>;
  return <>
    <ul className="studio-contrast-rows">{contrast.map(contrastRow)}</ul>
    {failing && <button type="button" className="studio-colour-fix" onClick={onFix}>Fix for me</button>}
  </>;
}

/** What goes inside the popover: the title with the contrast check pinned under it (always in view), then the area, the typed codes, the screen picker and the colours to reuse. */
export function ColourPopover({ roleKey = 'bgColor', theme = {}, recent = [], onCommit = () => undefined, onStart, onEnd, onUndo }: Readonly<Props>): ReactElement {
  const role = colourRole(roleKey);
  const hex = roleStart(theme, roleKey);
  const feedback = useColourFeedback(hex, onCommit);
  const { commit } = feedback;
  const codes = useColourCodes(hex, commit, onStart, onEnd);
  const contrast = contrastRows(theme, roleKey, hex);
  const failing = Array.isArray(contrast) && contrast.some(row => !row.pass);
  const onPage = pageColours(theme).filter(colour => colour !== hex);
  return <div className="studio-colour-body">
    <div className="studio-colour-pinned">
      <div className="studio-colour-head">
        <i aria-hidden="true" className="studio-colour-now" style={{ background: hex }} />
        <h3>{role.label} colour</h3>
        <button type="button" className="studio-colour-done" popoverTarget={`studio-colour-pop-${roleKey}`} popoverTargetAction="hide">Done</button>
      </div>
      <div className="studio-colour-contrast" data-pass={Array.isArray(contrast) ? String(!failing) : undefined}>
        {contrastBody(contrast, failing, () => feedback.fix(theme, roleKey))}
        <p className="studio-colour-message" role="status">{feedback.message}{feedback.undoable && onUndo && <> <button type="button" className="studio-colour-undo" onClick={() => feedback.undo(onUndo)}>Undo</button></>}</p>
      </div>
    </div>
    <ColourArea hex={hex} label={role.label} onChange={commit} onStart={onStart} onEnd={onEnd} />
    <div className="studio-colour-modes">
      <div className="studio-colour-formats" role="group" aria-label="Colour code type">
        {FORMATS.map(item => <button key={item.id} type="button" aria-pressed={codes.format === item.id} onClick={() => codes.chooseFormat(item.id)}>{item.label}</button>)}
      </div>
      {eyeDropperAvailable() && <button type="button" className="studio-colour-eyedropper" aria-label="Pick a colour from the screen" title="Pick from screen" onClick={() => void pickFromScreen(commit)}><Eyedropper size={20} aria-hidden="true" /></button>}
    </div>
    {codes.format === 'hex' ? hexField(role, hex, codes) : boxesField(role, codes)}
    {codeError(codes)}
    <small className="studio-colour-formatted">{formatRgb(hex)} · {formatHsl(hex)}</small>
    <Swatches title="Recent" colours={recent.filter(colour => colour !== hex)} onPick={commit} />
    <Swatches title="On this page" colours={onPage} onPick={commit} names={swatchNames(theme)} />
  </div>;
}
