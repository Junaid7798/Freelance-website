import { useId, useState, type ReactElement } from 'react';
import { COLOR_TOKENS, type ColorRef } from '@/lib/creatorAppearanceTypes';

interface Props {
  label: string;
  value: ColorRef | undefined;
  /** Receives undefined to go back to inheriting. Only lowercase six-digit hex or a token is ever passed. */
  onChange: (value: ColorRef | undefined) => void;
}

const TOKEN_LABELS: Record<(typeof COLOR_TOKENS)[number], string> = { ink: 'Text', muted: 'Muted text', accent: 'Accent', surface: 'Card surface', line: 'Line', page: 'Page background' };
const HEX = /^#[0-9a-f]{6}$/;

/** A colour is a page colour (follows the theme) or one fixed lowercase hex. A draft hex is applied only by the explicit button. */
export function AppearanceColorControl({ label, value, onChange }: Props): ReactElement {
  const id = useId();
  const isHex = value !== undefined && HEX.test(value);
  const [choosing, setChoosing] = useState(false);
  const [draft, setDraft] = useState<string>(isHex ? value : '#336699');
  const selected = choosing || isHex ? 'custom' : value ?? '';
  return <div className="studio-field studio-appearance-color">
    <label htmlFor={id}><span>{label}</span></label>
    <select id={id} value={selected} onChange={event => {
      const next = event.target.value;
      if (next === 'custom') { setChoosing(true); return; }
      setChoosing(false);
      onChange(next === '' ? undefined : next as ColorRef);
    }}>
      <option value="">Default</option>
      {COLOR_TOKENS.map(token => <option key={token} value={token}>{TOKEN_LABELS[token]}</option>)}
      <option value="custom">Custom colour</option>
    </select>
    {selected === 'custom' && <div className="studio-inline-options">
      <input type="color" aria-label={`${label} custom colour`} value={HEX.test(draft) ? draft : '#336699'} onChange={event => setDraft(event.target.value.toLowerCase())} />
      <button type="button" disabled={!HEX.test(draft) || draft === value} onClick={() => { onChange(draft as ColorRef); setChoosing(false); }}>Use this colour</button>
    </div>}
  </div>;
}
