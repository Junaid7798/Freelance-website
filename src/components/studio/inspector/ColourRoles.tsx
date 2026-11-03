import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type ToggleEvent } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { COLOUR_ROLES, roleColour, roleNotes, withRoleColour, type RoleKey } from '@/lib/studio/colourRoles';
import { currentTemplate } from '@/lib/studio/quickStyle';
import { formatRatio } from '@/lib/studio/colorContrast';
import { themeContrastIssues } from '@/lib/studio/contrast';
import { placePopover } from '@/lib/studio/popoverPlacement';
import { addRecent, readRecent, writeRecent } from '@/lib/studio/recentColours';
import { ColourPopover } from './ColourPopover';
import './colour.css';

interface Props {
  theme: ThemeConfig;
  applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit?: () => void;
  endAppearanceEdit?: () => void;
  /** False when the page does not show link-button colours, so Button is not judged. The same flag the Readability card uses. */
  linkButtons?: boolean;
  /** Steps the theme back one change; the popover offers it right after Fix for me. */
  onUndo?: () => void;
}

/** Below this width the popover is a sheet along the bottom edge; the floating panel needs room beside the swatch. */
const SHEET_BELOW_WIDTH = 1100;
const SHEET_MAX_HEIGHT = 720;
const ROLE_NOTES_ID = 'studio-role-notes';
/** The share of the visible height a sheet may take. */
const SHEET_SHARE = 0.85;
/** Room kept above the swatch for the sticky toolbar and chips. */
const STICKY_CLEARANCE = 140;
const GAP = 8;
/** Room kept under the tiles when they are let down to give a panel above them more height: the tiles plus their hint stay in view. */
const TILES_FOOT = 60;
/** The height the panel likes to have; with less room under the tiles it opens above them when that side is roomier. */
const WANTED_HEIGHT = 520;
/** Which readability check judges which role tile. The Button tile is judged by its text. */
const ISSUE_ROLE: Record<string, RoleKey> = { titleColor: 'titleColor', bioColor: 'bioColor', accentColor: 'accentColor', buttonTextColor: 'buttonColor' };

type Shown = { mode: 'sheet'; maxHeight: number } | { mode: 'anchored'; left: number; width: number; maxHeight: number; top?: number; bottom?: number };

const popoverId = (key: RoleKey): string => `studio-colour-pop-${key}`;

function surfaceStyle(placement: Shown | null): CSSProperties | undefined {
  if (!placement) return undefined;
  if (placement.mode === 'sheet') return { maxHeight: placement.maxHeight };
  return { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, top: placement.top ?? 'auto', bottom: placement.bottom ?? 'auto' };
}

/** The visual viewport is what the person actually sees (an on-screen keyboard shrinks it), so it wins when the browser has one. */
function visibleHeight(): number {
  return window.visualViewport?.height ?? window.innerHeight;
}

/** What scrolls the tiles: the editor column on a wide window (it is its own scroll area there), the page itself otherwise. */
function scrollerOf(button: HTMLElement): { scrollBy: (options: ScrollToOptions) => void } {
  const column = button.closest<HTMLElement>('.studio-edit-column');
  return column && /auto|scroll/.test(getComputedStyle(column).overflowY) ? column : window;
}

/**
 * Where the popover goes for this swatch. Under 1100px it is a sheet along the bottom edge; wider, a panel that stays inside the editor column and is never taller than the room on its side.
 */
function place(button: HTMLElement): Shown {
  const own = button.getBoundingClientRect();
  // The panel opens under (or over) the whole row of tiles, never over a neighbour's readability flag.
  const row = button.closest('.studio-roles')?.getBoundingClientRect();
  const box = row ? { left: own.left, top: row.top, bottom: row.bottom, width: own.width, height: row.height } : own;
  const height = visibleHeight();
  if (window.innerWidth < SHEET_BELOW_WIDTH) {
    // The sheet takes most of the screen, tiles and all: its own header shows the colour being changed, and a sheet cut down to the room
    // under the tiles ended above the colour code. What does not fit still scrolls inside it.
    return { mode: 'sheet', maxHeight: Math.floor(Math.min(SHEET_MAX_HEIGHT, height * SHEET_SHARE)) };
  }
  const column = button.closest('.studio-edit-column')?.getBoundingClientRect();
  const right = column ? Math.min(column.right, window.innerWidth) : window.innerWidth;
  const beside = (anchor: { left: number; top: number; width: number; height: number }): ReturnType<typeof placePopover> => placePopover(anchor, { width: right, height }, undefined, WANTED_HEIGHT);
  let placed = beside({ left: box.left, top: box.top, width: box.width, height: box.height });
  // On a short window the room under the tiles is less than the panel wants, so its last field (the colour code) would sit past the bottom edge.
  // Opening under the tiles: bring them up, as far as the sticky toolbar and chips allow. Opening above them (the roomier side): let them down, keeping the
  // tiles and their hint in view. Then measure again; whatever still does not fit scrolls inside the panel.
  if (placed.mode === 'anchored' && placed.maxHeight < WANTED_HEIGHT) {
    const lacking = WANTED_HEIGHT - placed.maxHeight;
    const shift = placed.top === undefined ? -Math.min(lacking, Math.max(0, height - box.bottom - TILES_FOOT)) : Math.min(lacking, Math.max(0, box.top - STICKY_CLEARANCE));
    if (shift !== 0) {
      scrollerOf(button).scrollBy({ top: shift, behavior: 'auto' });
      const moved = (button.closest('.studio-roles') ?? button).getBoundingClientRect();
      placed = beside({ left: own.left, top: moved.top, width: own.width, height: moved.height });
    }
  }
  if (placed.mode === 'sheet') return { mode: 'sheet', maxHeight: Math.floor(Math.min(SHEET_MAX_HEIGHT, height * SHEET_SHARE)) };
  return { ...placed, left: Math.max((column?.left ?? 0) + GAP, placed.left) };
}

/** A warning triangle, so the flag never relies on colour alone; the ratio is always there as text too. */
function WarnIcon(): ReactElement {
  return <svg className="studio-role-flag-icon" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="M8 1.6 15 14H1L8 1.6Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M8 6.4v3.4M8 11.6v.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
}

/**
 * The Colour section's own controls: one button per role (Background, Title, Text, Accent, Button), each opening a popover with a
 * colour area, typed codes, contrast check and reusable colours. It is the swatch strip at the head of the section, made tappable;
 * the colour fields below stay as they were. A role that is hard to read on the page shows its ratio on the tile.
 */
export function ColourRoles({ theme = {}, applyTheme = () => undefined, beginAppearanceEdit, endAppearanceEdit, linkButtons = true, onUndo }: Readonly<Props>): ReactElement {
  const [open, setOpen] = useState<RoleKey | null>(null);
  const [placed, setPlaced] = useState<{ key: RoleKey; placement: Shown } | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const buttons = useRef<Partial<Record<RoleKey, HTMLButtonElement | null>>>({});
  /** The last colour this popover committed, to remember it as recent once the popover closes. */
  const committed = useRef<string | null>(null);
  // The same checks as the Readability card, so a tile and the card never disagree.
  const flags: Partial<Record<RoleKey, { ratio: string; label: string }>> = {};
  for (const issue of themeContrastIssues(theme, { linkButtons })) {
    const key = ISSUE_ROLE[issue.key];
    if (key && !flags[key]) flags[key] = { ratio: formatRatio(issue.ratio), label: issue.label };
  }

  const measure = (key: RoleKey): void => {
    const button = buttons.current[key];
    if (button) setPlaced({ key, placement: place(button) });
  };

  // Keep the popover with its swatch while the pane scrolls or the window changes size.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const follow = (): void => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; measure(open); }); };
    document.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('resize', follow);
    window.visualViewport?.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('scroll', follow, { capture: true });
      window.removeEventListener('resize', follow);
      window.visualViewport?.removeEventListener('resize', follow);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [open]);

  const toggled = (key: RoleKey, event: ToggleEvent<HTMLDivElement>): void => {
    if (event.newState === 'open') {
      setOpen(key);
      setRecent(readRecent());
      committed.current = null;
      event.currentTarget.focus({ preventScroll: true });
      return;
    }
    setOpen(current => current === key ? null : current);
    // A gesture still open when the popover goes away (Esc, a tap outside) ends here, so it stays one undo step.
    endAppearanceEdit?.();
    if (committed.current) { writeRecent(addRecent(readRecent(), committed.current)); committed.current = null; }
  };

  const notes = roleNotes(currentTemplate(theme).id, linkButtons);
  const commit = (key: RoleKey, hex: string): void => { committed.current = hex; applyTheme(withRoleColour(theme, key, hex)); };

  return <div className="studio-colour-tools">
    <ul className="studio-roles" aria-label="Colour roles">
      {COLOUR_ROLES.map(role => {
        const colour = roleColour(theme, role.key);
        const id = popoverId(role.key);
        const flag = flags[role.key];
        return <li key={role.key}>
          <button type="button" className="studio-role" data-role={role.key} data-flag={flag ? 'fail' : undefined} data-idle={role.key === 'buttonColor' && !linkButtons ? 'true' : undefined} ref={node => { buttons.current[role.key] = node; }} popoverTarget={id} aria-haspopup="dialog" aria-expanded={open === role.key}
            title={role.key === 'buttonColor' && notes.length > 0 ? notes.join(' ') : undefined} aria-describedby={role.key === 'buttonColor' && notes.length > 0 ? ROLE_NOTES_ID : undefined}
            onClick={() => measure(role.key)}>
            <i aria-hidden="true" data-empty={colour ? undefined : 'true'} style={colour ? { background: colour } : undefined} />
            <span>{role.label}</span>
            <small>{colour ? colour.toLowerCase() : 'Template'}</small>
            {flag && <em className="studio-role-flag"><WarnIcon />{flag.ratio}<span className="studio-vh"> is too low to read {flag.label.toLowerCase()}</span></em>}
          </button>
          <div id={id} className="studio-colour-pop" popover="auto" role="dialog" aria-label={`${role.label} colour`} tabIndex={-1} data-mode={placed?.key === role.key ? placed.placement.mode : undefined}
            style={placed?.key === role.key ? surfaceStyle(placed.placement) : undefined} onToggle={event => toggled(role.key, event)}>
            {open === role.key && <ColourPopover roleKey={role.key} theme={theme} recent={recent} onCommit={hex => commit(role.key, hex)} onStart={beginAppearanceEdit} onEnd={endAppearanceEdit} onUndo={onUndo} />}
          </div>
        </li>;
      })}
    </ul>
    <small className="studio-hint">Tap a colour to change it. Any colour is allowed.</small>
    {/* Why a tile is idle is a tooltip on the tile, and stays here for screen readers, so the strip is not followed by a two-line excuse. */}
    {notes.length > 0 && <small id={ROLE_NOTES_ID} className="studio-hint studio-role-notes studio-sr-only">{notes.join(' ')}</small>}
  </div>;
}
