'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { CreatorProfile } from '@/lib/types';
import type { PreviewEditing, PreviewEditTarget } from '@/lib/studio/previewEditing';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { backgroundDesignTarget, designTargetFor, isBlankPageClick, type DesignTarget } from '@/lib/studio/previewDesignTargets';
import { useInspectorFocus } from './inspector/InspectorFocus';
import type { SelectChip } from './PreviewSelectChip';

interface Options {
  profile: CreatorProfile;
  editing: PreviewEditing | undefined;
  /** False while a style is being tried or links are being tested: a click there must not open design controls for a page the preview is not showing. */
  enabled: boolean;
}

interface LastClick { alt: boolean; point: { x: number; y: number } | null; anchor: DOMRect | null }

export interface PreviewDesignSelect {
  /** The editing callbacks to hand the renderer: the same ones, with `onEdit` aware of design targets. */
  editing: PreviewEditing | undefined;
  /** Handlers for the element that wraps the rendered page. */
  surface: { onClickCapture: (event: MouseEvent<HTMLElement>) => void; onClick: (event: MouseEvent<HTMLElement>) => void } | undefined;
  /** True while old hover outlines should stay hidden: the pointer has not moved since a choice was made. */
  quiet: boolean;
  chip: SelectChip | null;
  onContent: () => void;
  onStyle: () => void;
  onClose: () => void;
}

/** One pane at a time (the dock is showing): a click that opens the content editor would hide the preview, so the choice comes first. */
function panesExclusive(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1099px)').matches;
}

function open(design: DesignTarget, focus: ReturnType<typeof useInspectorFocus>['focusSection']): void {
  focus(design.section, design.role ? { role: design.role } : undefined);
  // The page the click came from keeps keyboard focus when the chip goes away, which draws a second outline next to the selection.
  window.requestAnimationFrame(() => {
    const held = document.activeElement;
    if (held instanceof HTMLElement && held.closest('.studio-preview-column')) held.blur();
  });
}

/**
 * Select-to-edit for design. Content keeps what a click always did. On top of that:
 *  - a click on a name, bio, link, social row, photo or heading also offers "Style: …" in a small chip beside it;
 *  - Alt (Option) click goes straight to that design control;
 *  - a click on the empty page goes straight to Background (or its colour picker on a flat colour page);
 *  - where only one pane shows (phone, tablet), the chip comes first, so the preview is not swapped away before the choice.
 * The renderer is unchanged: this wraps `onEdit` and listens on the preview's wrapper, so public markup and hashes stay as they were.
 */
export function usePreviewDesignSelect({ profile, editing, enabled }: Options): PreviewDesignSelect {
  const { focusSection } = useInspectorFocus();
  const [chip, setChip] = useState<SelectChip | null>(null);
  const [pending, setPending] = useState<PreviewEditTarget | null>(null);
  const last = useRef<LastClick | null>(null);
  const counter = useRef(0);
  // True once the creator has moved on to styling or another tab: the old selection outline is not drawn until something is chosen again.
  const [moved, setMoved] = useState(false);
  // The pointer is still where the chip was, over some other item: its hover outline waits until the pointer moves again.
  const [quiet, setQuiet] = useState(false);
  const moveOn = (): void => { setMoved(true); setQuiet(true); };
  const close = (): void => { setChip(null); setPending(null); };
  useEffect(() => {
    const leave = (event: Event): void => {
      if (event.target instanceof Element && event.target.closest('.studio-tab-nav button, .studio-dock button')) { setMoved(true); setQuiet(true); }
    };
    document.addEventListener('click', leave, true);
    return () => document.removeEventListener('click', leave, true);
  }, []);
  useEffect(() => {
    if (!quiet) return;
    const wake = (): void => setQuiet(false);
    document.addEventListener('pointermove', wake, { once: true, passive: true });
    return () => document.removeEventListener('pointermove', wake);
  }, [quiet]);

  const buttonsScope = { buttons: appearanceScope(profile.themeConfig, { blocks: profile.blocks, avatarUrl: profile.avatarUrl, pageLayout: profile.pageLayout }).buttons };

  if (!enabled || !editing) return { editing, surface: undefined, quiet: false, chip: null, onContent: close, onStyle: close, onClose: close };

  const onEdit = (target: PreviewEditTarget): void => {
    const click = last.current;
    last.current = null;
    setMoved(false);
    setQuiet(false);
    const design = designTargetFor(target, profile.blocks, buttonsScope);
    if (!design) { close(); editing.onEdit(target); return; }
    if (click?.alt) { close(); moveOn(); open(design, focusSection); return; }
    const exclusive = panesExclusive();
    if (!click?.anchor) { close(); editing.onEdit(target); return; }
    // With both panes in view the content edit happens now, exactly as before; the chip only adds the design choice.
    if (!exclusive) editing.onEdit(target);
    counter.current++;
    const box = click.anchor;
    setPending(target);
    setChip({ id: counter.current, design, anchor: { left: box.left, top: box.top, width: box.width, height: box.height }, point: click.point, exclusive });
  };

  const surface: PreviewDesignSelect['surface'] = {
    onClickCapture: event => {
      const button = event.target instanceof Element ? event.target.closest('.profile-edit-button, .custom-section-edit') : null;
      last.current = { alt: event.altKey, point: event.detail > 0 ? { x: event.clientX, y: event.clientY } : null, anchor: button?.getBoundingClientRect() ?? null };
    },
    onClick: event => {
      if (event.defaultPrevented || !(event.target instanceof Element) || !isBlankPageClick(event.target, event.currentTarget)) return;
      close();
      moveOn();
      open(backgroundDesignTarget(profile.themeConfig), focusSection);
    },
  };

  return {
    // The chosen item shows as selected while the chip is open (a phone has not opened the editor yet), and not at all once styling has begun.
    editing: { ...editing, onEdit, selectedTarget: pending ?? (moved ? undefined : editing.selectedTarget) },
    surface,
    quiet,
    chip,
    onContent: () => { const target = pending; close(); if (target) editing.onEdit(target); },
    onStyle: () => { const target = pending; close(); const design = target ? designTargetFor(target, profile.blocks, buttonsScope) : null; if (design) { moveOn(); open(design, focusSection); } },
    onClose: close,
  };
}
