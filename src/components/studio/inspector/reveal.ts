import { styleSetting } from '@/lib/studio/styleRegistry';
import { inspectorSectionDomId, type InspectorSectionId } from './sections';

const FLASH_MS = 1300;

function calmMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Reading a layout property makes the browser apply pending style changes, so a class removed and re-added restarts its animation. */
function forceReflow(element: HTMLElement): number {
  return element.offsetWidth;
}

function flash(target: HTMLElement, className: string): void {
  target.classList.remove(className);
  forceReflow(target);
  target.classList.add(className);
  window.setTimeout(() => target.classList.remove(className), FLASH_MS);
}

/**
 * Scrolls only the pane that holds the Design tab, never an outer one. scrollIntoView would also move the Studio shell (which clips its overflow)
 * once the pane reaches its end, pushing the toolbar off screen.
 */
function scrollPaneTo(root: HTMLElement, target: HTMLElement, block: 'start' | 'center'): void {
  const pane = scrollingParent(root);
  const page = pane === document.scrollingElement || pane === document.documentElement;
  const view = page ? { top: 0, height: window.innerHeight } : pane.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  const margin = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
  const delta = block === 'start' ? box.top - view.top - margin : box.top + box.height / 2 - (view.top + view.height / 2);
  const behavior = calmMotion() ? 'auto' : 'smooth';
  if (page) window.scrollBy({ top: delta, behavior });
  else pane.scrollBy({ top: delta, behavior });
}

/** Scrolls to a control, focuses it and flags it briefly so the eye finds it. Runs a frame later so anything just opened has rendered. */
export function revealControl(root: HTMLElement | null, id: string): void {
  if (!root) return;
  window.requestAnimationFrame(() => {
    const target = root.querySelector<HTMLElement>(`[data-style-id="${id}"]`);
    if (!target) return;
    scrollPaneTo(root, target, 'center');
    target.querySelector<HTMLElement>('input, select, button, textarea')?.focus({ preventScroll: true });
    flash(target, 'is-found');
  });
}

/**
 * Shows a setting by its style id, opening its group's Show all first when it sits there, then scrolls to it and focuses it. Works on the page as it is:
 * false when the setting cannot be shown on this page (the caller shows the section instead), so no state is read or written here.
 */
export function openSettingControl(root: HTMLElement | null, id: string): boolean {
  const item = styleSetting(id);
  if (!root || !item) return false;
  if (root.querySelector(`[data-style-id="${id}"]`)) { revealControl(root, id); return true; }
  const toggle = item.depth === 'advanced' ? root.querySelector<HTMLButtonElement>(`[data-style-group="${item.group}"] .studio-style-depth[aria-expanded="false"]`) : null;
  if (!toggle) return false;
  toggle.click();
  // The group re-renders open on the next frame; revealControl then looks a frame later still, so the control is there to find.
  window.requestAnimationFrame(() => revealControl(root, id));
  return true;
}

/** Shows and focuses a setting by its style id from outside the inspector (a tile or a hint that offers to add the missing picture). False when the Design tab or the setting is not on screen. */
export function focusStyleControl(id: string): boolean {
  if (typeof document === 'undefined') return false;
  return openSettingControl(document.querySelector<HTMLElement>('.studio-inspector'), id);
}

/** Scrolls a section to just under the sticky nav (the section's own scroll-margin). `focus` also moves keyboard focus there and flags it, for jumps that did not come from the nav. */
export function scrollToSection(root: HTMLElement | null, id: InspectorSectionId, options: { focus?: boolean } = {}): void {
  if (!root) return;
  window.requestAnimationFrame(() => {
    const target = root.querySelector<HTMLElement>(`#${inspectorSectionDomId(id)}`);
    if (!target) return;
    scrollPaneTo(root, target, 'start');
    if (options.focus) {
      target.focus({ preventScroll: true });
      flash(target, 'is-focused');
    }
  });
}

/** The pane that scrolls the Design tab: the editor column on a wide window, the page itself on a narrow one. */
export function scrollingParent(node: HTMLElement): HTMLElement {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    const overflow = window.getComputedStyle(parent).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

export function isScrolledToEnd(scroller: HTMLElement): boolean {
  return scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
}

/**
 * Tells the CSS where the chip nav sticks and how far a jump must stop short of it. The nav sits under whatever sticks above it:
 * the toolbar on a narrow screen, the Content / Design / Settings control inside the editor column on a wide one.
 * Measured rather than guessed because the toolbar wraps to two rows on a phone, and a scroll container's own padding shifts where sticky elements stop.
 */
export function syncStickyOffsets(host: HTMLElement): void {
  const wide = window.matchMedia('(min-width: 1100px)').matches;
  const above = document.querySelector<HTMLElement>(wide ? '.studio-edit-column > .studio-tab-nav' : '.studio-toolbar');
  const nav = host.querySelector<HTMLElement>('.studio-inspector-nav');
  if (!above || !nav) return;
  const top = Math.ceil(above.getBoundingClientRect().height);
  const padding = Number.parseFloat(window.getComputedStyle(scrollingParent(host)).paddingTop) || 0;
  host.style.setProperty('--inspector-top', `${top}px`);
  host.style.setProperty('--inspector-scroll-margin', `${Math.ceil(padding + top + nav.getBoundingClientRect().height)}px`);
}

export { calmMotion };
