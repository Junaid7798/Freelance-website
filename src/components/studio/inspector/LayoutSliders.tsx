import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { getBackgroundStyle, getButtonInlineStyle } from '@/lib/themePresets';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import { cornerUnavailable, RADIUS_STOPS, shadowUnavailable, SHADOW_STOPS, SPACING_STOPS, stopAt, stopIndex, type Stop } from '@/lib/studio/layoutOptions';
import { Select } from '../Fields';
import { slot, type StyleVisible } from '../StyleSlot';
import './inspector-layout.css';

/** Begin and end of one drag or key press, so a whole gesture is one undo step. Absent in tests and previews. */
export interface SliderGesture { beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }

interface SteppedSliderProps<T extends string> extends SliderGesture {
  id: string; label: string; stops: readonly Stop<T>[]; value: T | undefined; fallback: T; onPick: (value: T) => void;
  /** The page's theme, handed to `sample` so the pictures use its own button colours. */
  theme: ThemeConfig;
  /** A tiny picture of the current stop. A plain function, so no component is defined while rendering. `unavailable` is true when the slider cannot move. */
  sample: (stop: Stop<T>, theme: ThemeConfig, unavailable: boolean) => ReactNode;
  /** When set the slider is shown but cannot move, and this says why. */
  unavailable?: string | null;
}

/**
 * A native range over a closed set of values. The thumb's position is the stop's index, so only real values can be reached; the live value is
 * written out beside it, spoken as the range's value text, and every stop is labelled underneath. Pointer and key gestures bracket the change
 * so dragging across several stops records one undo step. A tick under each stop marks where the thumb rests. With only two stops the label row is the
 * readout (the chosen one is bold), so the written value is kept for assistive technology but not repeated on screen. Hook-free, called as a function.
 */
export function SteppedSlider<T extends string>({ id, label, stops, value, fallback, onPick, theme, sample, unavailable, beginAppearanceEdit, endAppearanceEdit }: Readonly<SteppedSliderProps<T>>): ReactElement {
  const index = stopIndex(stops, value, fallback);
  const current = stops[index];
  const reasonId = `${id}-reason`;
  return <div className="studio-slider" data-disabled={unavailable ? 'true' : undefined} data-stops={stops.length}>
    <div className="studio-slider-head"><label htmlFor={id}>{label}</label><output htmlFor={id}>{current.label}</output></div>
    <div className="studio-slider-row">
      <span className="studio-slider-sample" aria-hidden="true">{sample(current, theme, Boolean(unavailable))}</span>
      <div className="studio-slider-track">
        <input id={id} type="range" min={0} max={stops.length - 1} step={1} value={index} disabled={Boolean(unavailable)} aria-valuetext={current.label} aria-describedby={unavailable ? reasonId : undefined}
          onChange={event => { const next = stopAt(stops, Number(event.target.value)); if (next.value !== current.value) onPick(next.value); }}
          onPointerDown={beginAppearanceEdit} onKeyDown={beginAppearanceEdit} onPointerUp={endAppearanceEdit} onPointerCancel={endAppearanceEdit} onKeyUp={endAppearanceEdit} onBlur={endAppearanceEdit} />
        <ol className="studio-slider-stops" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
          {stops.map((stop, position) => <li key={stop.value} data-active={position === index ? 'true' : undefined} style={{ '--stop': position / Math.max(1, stops.length - 1) } as CSSProperties}>{stop.label}</li>)}
        </ol>
      </div>
    </div>
    {unavailable && <p className="studio-hint studio-pick-hint" id={reasonId}>{unavailable}</p>}
  </div>;
}

/** A page-coloured patch with a link-shaped box on it, drawn with the page's own button colours. */
function ButtonSwatch({ theme, patch }: { theme: ThemeConfig; patch: Partial<ThemeConfig> }): ReactElement {
  return <span className="studio-slider-stage" style={getBackgroundStyle(theme, { swatch: true })}>
    <i style={getButtonInlineStyle({ ...theme, ...patch })} />
  </span>;
}

function SpacingSample({ gap }: { gap: number }): ReactElement {
  return <span className="studio-slider-bars" style={{ gap }}><i /><i /><i /></span>;
}

type ButtonShapeValue = NonNullable<ThemeConfig['buttonShape']>;
type ButtonStyleValue = NonNullable<ThemeConfig['buttonStyle']>;
type DensityValue = NonNullable<ThemeConfig['density']>;

/** Sample pictures for the three sliders. */
function spacingSample(stop: Stop<DensityValue>): ReactNode {
  return <SpacingSample gap={SPACING_STOPS.find(item => item.value === stop.value)?.gap ?? 9} />;
}
function radiusSample(stop: Stop<ButtonShapeValue>, theme: ThemeConfig): ReactNode {
  return <ButtonSwatch theme={theme} patch={{ buttonShape: stop.value }} />;
}
function shadowSample(stop: Stop<ButtonStyleValue>, theme: ThemeConfig, unavailable: boolean): ReactNode {
  return <ButtonSwatch theme={theme} patch={{ buttonStyle: unavailable ? theme.buttonStyle : stop.value }} />;
}

interface PageLayoutControlsProps extends SliderGesture {
  theme: ThemeConfig; scope: AppearanceScope; visible?: StyleVisible; onChange: (patch: Partial<ThemeConfig>) => void;
}

/** Page width, spacing between items, and the corner and shadow feel of link buttons. Corners and shadow follow the Buttons settings, so they share its availability. */
export function PageLayoutControls({ theme, scope, visible, onChange, beginAppearanceEdit, endAppearanceEdit }: Readonly<PageLayoutControlsProps>): ReactElement {
  const gesture = { beginAppearanceEdit, endAppearanceEdit };
  const cornerReason = cornerUnavailable(scope);
  const shadowReason = shadowUnavailable(theme, scope);
  return <div className="studio-layout-controls">
    {slot(visible, 'layout-width', <Select label="Page width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} />)}
    {slot(visible, 'layout-spacing', <SteppedSlider id="studio-slider-spacing" label="Spacing between items" stops={SPACING_STOPS} value={theme.density} fallback="comfortable" {...gesture}
      onPick={density => onChange({ density })} theme={theme} sample={spacingSample} />)}
    <div className="studio-slider-set" data-style-id="layout-shape">
      <p className="studio-style-subhead">Corners and shadow</p>
      {cornerReason ? <p className="studio-hint">{cornerReason}</p> : <>
        <SteppedSlider id="studio-slider-radius" label="Corner radius" stops={RADIUS_STOPS} value={theme.buttonShape} fallback="rounded" {...gesture}
          onPick={buttonShape => onChange({ buttonShape })} theme={theme} sample={radiusSample} />
        <SteppedSlider id="studio-slider-shadow" label="Button shadow" stops={SHADOW_STOPS} value={theme.buttonStyle} fallback="fill" {...gesture} unavailable={shadowReason}
          onPick={buttonStyle => onChange({ buttonStyle })} theme={theme} sample={shadowSample} />
      </>}
    </div>
  </div>;
}
