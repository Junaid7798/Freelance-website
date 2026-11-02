import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import type { ThemeConfig } from '@/lib/types';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import {
  ALIGNMENT_OPTIONS, arrangementPicks, canReturnToDefaultArrangement, coverHint, pendingCoverLine, defaultArrangementTheme, headerStyleOptions, nextRadioIndex, resolveHeader,
  shownHeader, type PickerOption,
} from '@/lib/studio/layoutOptions';
import { arrangementNeedsWideScreen } from '@/lib/studio/arrangements';
import { slot, type StyleVisible } from '../StyleSlot';
import { ArrangementArt, HeaderArt, thumbPalette } from './LayoutThumbs';
import './inspector-layout.css';

/** `inactive` marks a tile that is chosen but cannot show yet (a cover style with no cover image). */
export interface PickerTile<T extends string> extends PickerOption<T> { art: ReactNode; tag?: string; inactive?: boolean }

interface ThumbPickerProps<T extends string> {
  /** Names the group for assistive technology and is also the visible heading. */
  label: string; value: T; tiles: readonly PickerTile<T>[]; onPick: (value: T) => void; describedBy?: string;
}

/**
 * A radio group of small pictures. Arrow keys, Home and End move the choice and the focus together; Space and Enter pick the focused tile.
 * Only the chosen tile is in the tab order. Hook-free, called as a function.
 */
export function ThumbPicker<T extends string>({ label, value, tiles, onPick, describedBy }: Readonly<ThumbPickerProps<T>>): ReactElement {
  const checked = tiles.findIndex(tile => tile.value === value);
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    const at = tiles.findIndex(tile => tile.value === (event.target as HTMLElement).dataset?.value);
    const to = nextRadioIndex(event.key, at, tiles.length);
    if (to === null) return;
    event.preventDefault();
    if (tiles[to].value !== value) onPick(tiles[to].value);
    event.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[to]?.focus();
  };
  const slug = label.replace(/\W+/g, '-').toLowerCase();
  // The tag is read as the radio's description, not as part of its name, so it is announced once.
  const tagId = (tile: PickerTile<T>): string | undefined => tile.tag ? `studio-pick-tag-${slug}-${tile.value}` : undefined;
  return <div className="studio-pick-group">
    <p className="studio-pick-label" id={`studio-pick-${slug}`}>{label}</p>
    <div className="studio-pick" role="radiogroup" aria-labelledby={`studio-pick-${slug}`} aria-describedby={describedBy} onKeyDown={move}>
      {tiles.map((tile, index) => <button type="button" role="radio" key={tile.value} data-value={tile.value} aria-checked={tile.value === value} aria-describedby={tagId(tile)} data-inactive={tile.inactive ? 'true' : undefined} tabIndex={index === Math.max(checked, 0) ? 0 : -1}
        onClick={() => { if (tile.value !== value) onPick(tile.value); }}>
        {tile.art}
        <strong>{tile.label}</strong>
        <small>{tile.hint}</small>
        {tile.tag && <em className="studio-pick-tag" id={tagId(tile)} aria-hidden="true">{tile.tag}</em>}
      </button>)}
    </div>
  </div>;
}

/** The chosen tile says in words that it is waiting; the others say what they need. */
function styleTag(pending: boolean, needsCover: boolean): string | undefined {
  if (pending) return 'Pending';
  return needsCover ? 'Needs a cover image' : undefined;
}

function arrangementTag(pick: { designed?: boolean; plain?: boolean }): string | undefined {
  if (pick.designed) return 'Designed for this template';
  return pick.plain ? 'Plain rows' : undefined;
}

interface HeaderPickersProps {
  theme: ThemeConfig; scope: AppearanceScope; avatarUrl?: string; archetypeId?: string; visible?: StyleVisible; onChange: (patch: Partial<ThemeConfig>) => void;
}

/** Header style (none, large or slim cover) and where the photo and name sit. The pictures follow the page's other choice, so they match the preview. */
export function HeaderPickers({ theme, scope, avatarUrl = '', archetypeId, visible, onChange }: Readonly<HeaderPickersProps>): ReactElement {
  const resolved = resolveHeader(theme, avatarUrl, archetypeId);
  const align = theme.profileLayout || 'centered';
  const hint = coverHint(resolved);
  const pendingLine = pendingCoverLine(resolved, scope);
  const palette = thumbPalette(theme);
  const styleTiles: PickerTile<typeof resolved.header>[] = headerStyleOptions(scope.updated).map(option => {
    const needsCover = option.value !== 'classic' && !resolved.hasCover;
    const pending = needsCover && option.value === resolved.header;
    // The chosen tile says in words that it is waiting; the others say what they need.
    return { ...option, art: <HeaderArt style={option.value} align={align} palette={palette} />, tag: styleTag(pending, needsCover), inactive: pending };
  });
  const shown = shownHeader(resolved);
  const alignTiles = ALIGNMENT_OPTIONS.map(option => ({ ...option, art: <HeaderArt style={shown} align={option.value} palette={palette} /> }));
  return <>
    {slot(visible, 'header-style', <>
      <ThumbPicker label={scope.updated ? 'Cover photo' : 'Header style'} value={resolved.header} tiles={styleTiles} onPick={headerLayout => onChange({ headerLayout })} describedBy={hint ? 'studio-header-cover-hint' : undefined} />
      {hint && <p className="studio-hint studio-pick-hint" id="studio-header-cover-hint" role="status">{hint}{pendingLine && <span className="studio-pick-pending">{pendingLine}</span>}</p>}
    </>)}
    {slot(visible, 'header-alignment', <ThumbPicker label="Alignment" value={align} tiles={alignTiles} onPick={profileLayout => onChange({ profileLayout })} />)}
  </>;
}

interface ArrangementPickerProps {
  theme: ThemeConfig; visible?: StyleVisible; onChange: (patch: Partial<ThemeConfig>) => void; applyTheme: (theme: ThemeConfig) => void;
}

/** The five arrangements as pictures, offering only what this template can keep. Leaving the choice unset keeps the older look, so a way back is offered. */
export function ArrangementPicker({ theme, visible, onChange, applyTheme }: Readonly<ArrangementPickerProps>): ReactElement | null {
  const picks = arrangementPicks(theme);
  const selected = theme.contentLayout || 'stack';
  const palette = thumbPalette(theme);
  const tiles: PickerTile<typeof selected>[] = picks.map(pick => ({
    value: pick.value, label: pick.label, hint: pick.hint, art: <ArrangementArt layout={pick.value} palette={palette} />,
    tag: arrangementTag(pick),
  }));
  const wide = arrangementNeedsWideScreen(theme.contentLayout, theme.contentWidth);
  return slot(visible, 'layout-arrangement', <>
    <ThumbPicker label="How your items are arranged" value={selected} tiles={tiles} onPick={contentLayout => onChange({ contentLayout })} />
    {canReturnToDefaultArrangement(theme) && <button type="button" className="studio-pick-default" onClick={() => applyTheme(defaultArrangementTheme(theme))}>Use the template&apos;s own arrangement</button>}
    {wide && <p className="studio-hint studio-pick-hint">
      <span className="studio-pick-wide">Some of these choices (two columns, a wide page, magazine indents) only show on larger screens. Switch the preview to Wide to see them.</span>
      <span className="studio-pick-narrow">Some of these choices (two columns, a wide page, magazine indents) show on a tablet or computer; a phone keeps one column.</span>
    </p>}
  </>);
}
