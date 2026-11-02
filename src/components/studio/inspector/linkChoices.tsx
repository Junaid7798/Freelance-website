import type { ReactElement } from 'react';
import { BUTTON_SHAPES } from '@/lib/themePresets';
import type { ThemeConfig } from '@/lib/types';
import type { SegmentOption } from './SegmentedChoice';

/** The choices of the Links & icons section, each with a tiny drawing. The values are the ones the theme already stores. */

type IconStyle = NonNullable<ThemeConfig['socialIconStyle']>;
type IconPlacement = NonNullable<ThemeConfig['socialPosition']>;
type Corner = NonNullable<ThemeConfig['buttonShape']>;

export const ICON_STYLE_OPTIONS: readonly SegmentOption<IconStyle>[] = [
  { value: 'minimal', label: 'Minimal', mark: <i data-icon="minimal" /> },
  { value: 'circle', label: 'Circle', mark: <i data-icon="circle" /> },
  { value: 'pill', label: 'Pill', mark: <i data-icon="pill" /> },
  { value: 'colored', label: 'Platform colours', mark: <i data-icon="colored" /> },
];

/** A page schematic: a row of icon dots above or below the lines of content. */
function placementMark(above: boolean): ReactElement {
  const dots = above ? 7 : 17;
  const lines = above ? [12, 16] : [6, 10];
  return <svg viewBox="0 0 24 24" width="24" height="24" focusable="false">
    <rect x="2" y="2" width="20" height="20" rx="3" className="studio-seg-frame" />
    <circle cx="8" cy={dots} r="1.7" /><circle cx="13" cy={dots} r="1.7" />
    {lines.map((y, index) => <rect key={y} x="5" y={y} width={index ? 10 : 14} height="2" rx="1" className="studio-seg-line" />)}
  </svg>;
}

export const ICON_PLACEMENT_OPTIONS: readonly SegmentOption<IconPlacement>[] = [
  { value: 'above', label: 'Above content', mark: placementMark(true) },
  { value: 'below', label: 'Below content', mark: placementMark(false) },
];

export const CORNER_OPTIONS: readonly SegmentOption<Corner>[] = BUTTON_SHAPES.map(shape => ({ value: shape.id, label: shape.name, mark: <i data-corner={shape.id} /> }));
