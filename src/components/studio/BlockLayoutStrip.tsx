import { ReactElement, ReactNode, useId, useState } from 'react';
import type { BlockLayout } from '@/lib/blockTypes';
import type { ProfileBlock } from '@/lib/types';
import { SHAPE_COPY, SHAPE_OPTIONS, shapeNeedsImage, shownShape, type ShapeGate } from '@/lib/studio/blockShapes';

// 24px glyphs, 1.5 stroke; filled parts use a .35 opacity fill.
const GLYPHS: Record<BlockLayout, ReactNode> = {
  list: <><rect x="3" y="7" width="18" height="10" rx="2.5" /><path d="M7 12h8" /></>,
  thumbnail: <><rect x="3" y="6" width="18" height="12" rx="2" /><rect x="5.5" y="8.5" width="7" height="7" rx="1" fill="currentColor" fillOpacity=".35" /><path d="M14.5 10.5h4M14.5 13.5h2.5" /></>,
  feature: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M4 13V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8z" fill="currentColor" fillOpacity=".35" /><path d="M7 16.5h8" /></>,
  half: <><rect x="3" y="6" width="8" height="12" rx="2" /><rect x="13" y="6" width="8" height="12" rx="2" /><path d="M5 15h4M15 15h4" /></>,
};

interface Props { block: ProfileBlock; gate: ShapeGate; onShape: (layout: BlockLayout) => void; onSwitchToStack?: () => void; }

/** Pick how a link or card is drawn on the page. Only offered where the renderer can honour it. */
export function BlockLayoutStrip({ block, gate, onShape, onSwitchToStack }: Props): ReactElement {
  const id = useId();
  const [switched, setSwitched] = useState(false);
  if (gate === 'engine') return <p className="studio-hint studio-shape-note">{SHAPE_COPY.engine}</p>;
  const shown = shownShape(block);
  const disabled = gate !== 'ready';
  return <div className="studio-shape-strip">
    <fieldset disabled={disabled} className="studio-shape-set">
      <legend id={`${id}-label`}>Shape</legend>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="studio-shape-options">
        {SHAPE_OPTIONS.map(option => <label key={option.value} className="studio-shape-option" data-checked={shown === option.value || undefined}>
          <input type="radio" name={`${id}-shape`} className="studio-sr-only" value={option.value} checked={shown === option.value} onChange={() => onShape(option.value)} />
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{GLYPHS[option.value]}</svg>
          <span>{option.label}</span>
        </label>)}
      </div>
    </fieldset>
    {gate === 'arrangement' && <div className="studio-shape-switch">
      <p className="studio-hint">{SHAPE_COPY.arrangement}</p>
      {onSwitchToStack && <button type="button" onClick={() => { onSwitchToStack(); setSwitched(true); }}>Switch to Stack</button>}
    </div>}
    {gate === 'ready' && switched && <p className="studio-hint" role="status">{SHAPE_COPY.switched}</p>}
    {gate === 'ready' && shapeNeedsImage(block) && <p className="studio-hint">{SHAPE_COPY.needsImage}</p>}
  </div>;
}
