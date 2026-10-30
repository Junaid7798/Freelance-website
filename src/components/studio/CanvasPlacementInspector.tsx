'use client';

import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import type { CanvasPlacement } from '@/lib/creatorCanvasTypes';

interface Props {
  placement: CanvasPlacement;
  viewport: 'desktop' | 'mobile';
  onChange: (placement: CanvasPlacement) => boolean | void;
  onResetMobile: () => boolean | void;
  pendingScope?: string;
  onPendingChange?: (scope: string, pending: boolean) => void;
}

interface PlacementField {
  key: keyof CanvasPlacement;
  label: string;
  min: number;
  max: number;
}

interface PlacementDraft {
  key: keyof CanvasPlacement;
  value: string;
  source: string;
}

const MAX_PERCENT = 100;
const PERCENT_STEP = 1;
const PIXEL_STEP = 8;
const FIELDS: readonly PlacementField[] = [
  { key: 'xPercent', label: 'Horizontal position (%)', min: 0, max: MAX_PERCENT },
  { key: 'yPx', label: 'Vertical position (px)', min: 0, max: 10000 },
  { key: 'widthPercent', label: 'Width (%)', min: 0.1, max: MAX_PERCENT },
  { key: 'minHeightPx', label: 'Minimum height (px)', min: 1, max: 10000 },
  { key: 'rotation', label: 'Rotation (degrees)', min: -360, max: 360 },
  { key: 'layer', label: 'Layer', min: 0, max: 1000 },
];
const ACTIONS: readonly { label: string; key: keyof CanvasPlacement; delta: number }[] = [
  { label: 'Move left', key: 'xPercent', delta: -PERCENT_STEP },
  { label: 'Move right', key: 'xPercent', delta: PERCENT_STEP },
  { label: 'Move up', key: 'yPx', delta: -PIXEL_STEP },
  { label: 'Move down', key: 'yPx', delta: PIXEL_STEP },
  { label: 'Make narrower', key: 'widthPercent', delta: -PERCENT_STEP },
  { label: 'Make wider', key: 'widthPercent', delta: PERCENT_STEP },
  { label: 'Make shorter', key: 'minHeightPx', delta: -PIXEL_STEP },
  { label: 'Make taller', key: 'minHeightPx', delta: PIXEL_STEP },
];

function validPlacement(placement: CanvasPlacement): boolean {
  return FIELDS.every(field => Number.isFinite(placement[field.key])
    && placement[field.key] >= field.min && placement[field.key] <= field.max)
    && placement.xPercent + placement.widthPercent <= MAX_PERCENT
    && Number.isInteger(placement.layer);
}

export function CanvasPlacementInspector({ placement, viewport, onChange, onResetMobile, pendingScope = 'canvas', onPendingChange }: Props): ReactElement {
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<PlacementDraft | null>(null);
  const errorId = useId();
  const scope = `${pendingScope}:${errorId}`;
  const pending = useRef(false);
  const callback = useRef(onPendingChange);
  useEffect(() => { callback.current = onPendingChange; }, [onPendingChange]);
  useEffect(() => {
    callback.current?.(scope, pending.current);
    return () => callback.current?.(scope, false);
  }, [scope]);
  const reportPending = (value: boolean): void => { pending.current = value; callback.current?.(scope, value); };
  const source = `${pendingScope}:${viewport}:${FIELDS.map(field => placement[field.key]).join(':')}`;
  const activeDraft = draft?.source === source ? draft : null;
  if (draft && !activeDraft) { setDraft(null); setError(''); }
  useEffect(() => { if (!activeDraft) { pending.current = false; callback.current?.(scope, false); } }, [source, activeDraft, scope]);
  const update = (key: keyof CanvasPlacement, rawValue: string): void => {
    const next = { ...placement, [key]: Number(rawValue) };
    if (!rawValue.trim() || !validPlacement(next)) {
      setError('Enter a number within the shown limits. Position and width must fit within 100%; layer must be a whole number.');
      return;
    }
    const wasPending = pending.current;
    reportPending(false);
    if (onChange(next) === false) { reportPending(wasPending); return; }
    setError(''); setDraft(null); reportPending(false);
  };
  const commitDraft = (key: keyof CanvasPlacement): void => {
    if (activeDraft?.key === key) update(key, activeDraft.value);
  };
  return <fieldset className="studio-canvas-placement studio-canvas-fields">
    <legend>{viewport === 'mobile' ? 'Mobile placement' : 'Desktop placement'}</legend>
    {FIELDS.map(field => {
      const max = field.key === 'xPercent' ? MAX_PERCENT - placement.widthPercent
        : field.key === 'widthPercent' ? MAX_PERCENT - placement.xPercent : field.max;
      const hintId = `${errorId}-${field.key}-limits`;
      return <label key={field.key} className="studio-field studio-canvas-field">
        {field.label}
        <input type="text" inputMode={field.key === 'layer' ? 'numeric' : 'decimal'} value={activeDraft?.key === field.key ? activeDraft.value : placement[field.key]}
          aria-describedby={error && activeDraft ? `${hintId} ${errorId}` : hintId} aria-invalid={error && activeDraft?.key === field.key ? 'true' : undefined}
          onChange={event => { setError(''); setDraft({ key: field.key, value: event.target.value, source }); reportPending(true); }}
          onBlur={() => commitDraft(field.key)}
          onKeyDown={event => {
            if (event.key === 'Enter') { event.preventDefault(); commitDraft(field.key); }
            if (event.key === 'Escape') { event.preventDefault(); setDraft(null); setError(''); reportPending(false); }
          }} />
        <span id={hintId} className="studio-hint">Allowed: {field.min} to {max}{field.key === 'layer' ? ', whole numbers only' : ''}.</span>
      </label>;
    })}
    <div role="group" aria-label="Move and resize without dragging" className="studio-canvas-actions">
      {ACTIONS.map(action => {
        const value = placement[action.key] + action.delta;
        const next = { ...placement, [action.key]: value };
        return <button key={action.label} type="button" disabled={!validPlacement(next)}
          onClick={() => update(action.key, String(value))}>{action.label}</button>;
      })}
    </div>
    {viewport === 'mobile' && <button type="button" onClick={() => {
      const wasPending = pending.current;
      reportPending(false);
      if (onResetMobile() === false) { reportPending(wasPending); return; }
      setError(''); setDraft(null);
    }}>Reset mobile placement</button>}
    {error && activeDraft && <p id={errorId} role="alert" className="studio-error">{error}</p>}
  </fieldset>;
}
