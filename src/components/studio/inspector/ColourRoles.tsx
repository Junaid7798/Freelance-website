import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type ToggleEvent } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { COLOUR_ROLES, roleColour, withRoleColour, type RoleKey } from '@/lib/studio/colourRoles';
import { placePopover, type Placement } from '@/lib/studio/popoverPlacement';
import { addRecent, readRecent, writeRecent } from '@/lib/studio/recentColours';
import { ColourPopover } from './ColourPopover';
import './colour.css';

interface Props {
  theme: ThemeConfig;
  applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit?: () => void;
  endAppearanceEdit?: () => void;
}

const popoverId = (key: RoleKey): string => `studio-colour-pop-${key}`;

function surfaceStyle(placement: Placement | null): CSSProperties | undefined {
  if (!placement || placement.mode === 'sheet') return undefined;
  return { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, top: placement.top ?? 'auto', bottom: placement.bottom ?? 'auto' };
}

/**
 * The Colour section's own controls: one button per role (Background, Title, Text, Accent, Button), each opening a popover with a
 * colour area, typed codes, contrast check and reusable colours. It is the swatch strip at the head of the section, made tappable;
 * the colour fields below stay as they were.
 */
export function ColourRoles({ theme = {}, applyTheme = () => undefined, beginAppearanceEdit, endAppearanceEdit }: Props): ReactElement {
  const [open, setOpen] = useState<RoleKey | null>(null);
  const [placed, setPlaced] = useState<{ key: RoleKey; placement: Placement } | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const buttons = useRef<Partial<Record<RoleKey, HTMLButtonElement | null>>>({});
  /** The last colour this popover committed, to remember it as recent once the popover closes. */
  const committed = useRef<string | null>(null);

  const measure = (key: RoleKey): void => {
    const box = buttons.current[key]?.getBoundingClientRect();
    if (box) setPlaced({ key, placement: placePopover({ left: box.left, top: box.top, width: box.width, height: box.height }, { width: window.innerWidth, height: window.innerHeight }) });
  };

  // Keep the popover with its swatch while the pane scrolls or the window changes size.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const follow = (): void => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; measure(open); }); };
    document.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('scroll', follow, { capture: true });
      window.removeEventListener('resize', follow);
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

  const commit = (key: RoleKey, hex: string): void => { committed.current = hex; applyTheme(withRoleColour(theme, key, hex)); };

  return <div className="studio-colour-tools">
    <ul className="studio-roles" aria-label="Colour roles">
      {COLOUR_ROLES.map(role => {
        const colour = roleColour(theme, role.key);
        const id = popoverId(role.key);
        return <li key={role.key}>
          <button type="button" className="studio-role" data-role={role.key} ref={node => { buttons.current[role.key] = node; }} popoverTarget={id} aria-haspopup="dialog" aria-expanded={open === role.key}
            onClick={() => measure(role.key)}>
            <i aria-hidden="true" data-empty={colour ? undefined : 'true'} style={colour ? { background: colour } : undefined} />
            <span>{role.label}</span>
            <small>{colour ?? 'Template'}</small>
          </button>
          <div id={id} className="studio-colour-pop" popover="auto" role="dialog" aria-label={`${role.label} colour`} tabIndex={-1} data-mode={placed?.key === role.key ? placed.placement.mode : undefined}
            style={placed?.key === role.key ? surfaceStyle(placed.placement) : undefined} onToggle={event => toggled(role.key, event)}>
            {open === role.key && <ColourPopover roleKey={role.key} theme={theme} recent={recent} onCommit={hex => commit(role.key, hex)} onStart={beginAppearanceEdit} onEnd={endAppearanceEdit} />}
          </div>
        </li>;
      })}
    </ul>
    <small className="studio-hint">Tap a colour to change it. Any colour is allowed.</small>
  </div>;
}
