import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { hexToHsv, hsvToHex, type Hsv } from '@/lib/studio/colorCodes';

interface Props {
  hex: string;
  label: string;
  onChange: (hex: string) => void;
  /** Focus is the gesture: Studio folds every change between start (focus or press) and end (blur) into one undo step. */
  onStart?: () => void;
  onEnd?: () => void;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const percent = (value: number): number => Math.round(value * 100);

/**
 * A saturation/brightness square with a hue slider under it. Works by pointer, touch and keyboard (arrows, Shift for bigger steps).
 * The hue is remembered while the colour is grey, so dragging through black, white or grey does not lose it.
 */
export function ColourArea({ hex = '#000000', label = 'Colour', onChange = () => undefined, onStart, onEnd }: Readonly<Props>): ReactElement {
  const [live, setLive] = useState<Hsv | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const shown = live && hsvToHex(live) === hex ? live : hexToHsv(hex);
  const update = (next: Hsv): void => {
    setLive(next);
    const nextHex = hsvToHex(next);
    if (nextHex !== hex) onChange(nextHex);
  };
  const fromPointer = (event: PointerEvent<HTMLDivElement>): void => {
    const box = surface.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return;
    update({ h: shown.h, s: clamp((event.clientX - box.left) / box.width), v: 1 - clamp((event.clientY - box.top) / box.height) });
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const move: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const delta = move[event.key];
    if (!delta) return;
    event.preventDefault();
    update({ h: shown.h, s: clamp(shown.s + delta[0]), v: clamp(shown.v + delta[1]) });
  };
  return <div className="studio-colour-area-wrap">
    <div ref={surface} className="studio-colour-area" role="slider" tabIndex={0} aria-label={`${label} saturation and brightness`} aria-roledescription="2D colour area"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(shown.s)} aria-valuetext={`Saturation ${percent(shown.s)}%, brightness ${percent(shown.v)}%`}
      style={{ backgroundColor: hsvToHex({ h: shown.h, s: 1, v: 1 }) }} onKeyDown={onKey} onFocus={onStart} onBlur={onEnd}
      onPointerDown={event => { event.currentTarget.focus(); event.currentTarget.setPointerCapture?.(event.pointerId); onStart?.(); fromPointer(event); }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture?.(event.pointerId)) fromPointer(event); }}
      onPointerUp={event => event.currentTarget.releasePointerCapture?.(event.pointerId)}>
      <i aria-hidden="true" className="studio-colour-thumb" style={{ left: `${percent(shown.s)}%`, top: `${100 - percent(shown.v)}%`, background: hex }} />
    </div>
    <input className="studio-colour-hue" type="range" min={0} max={360} step={1} value={Math.round(shown.h)} aria-label={`${label} hue`}
      onFocus={onStart} onBlur={onEnd}
      onChange={event => update({ h: Number(event.target.value), s: shown.s, v: shown.v })} />
  </div>;
}
