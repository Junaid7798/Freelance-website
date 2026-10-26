import { animate, createAnimatable, onScroll, splitText, stagger, utils, type JSAnimation, type TextSplitter } from 'animejs';

type Cleanup = () => void;

function all<T extends Element>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

const finePointer = (): boolean => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Runs once, the first time the element's top edge climbs above the lower 12% of the viewport. */
function onceVisible(element: Element, run: () => void): Cleanup {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    run();
  }, { rootMargin: '0px 0px -12% 0px' });
  observer.observe(element);
  return () => observer.disconnect();
}

/** Section headings rise out of a clip, line by line, the first time they are read. One typographic move, used everywhere. */
export function revealHeadings(root: ParentNode): Cleanup {
  const splits: TextSplitter[] = [];
  const watchers: Cleanup[] = [];
  for (const heading of all<HTMLElement>(root, '[data-split]')) {
    let revealed = false;
    let words: Element[] = [];
    // Splitting waits for web fonts, so the effect runs once the words exist (and again if a resize reflows the lines).
    splits.push(splitText(heading, { lines: { wrap: 'clip', class: 'split-line' }, words: { class: 'split-word' } }).addEffect(self => {
      words = self.words;
      if (!revealed) utils.set(words, { y: '112%' });
    }));
    watchers.push(onceVisible(heading, () => {
      revealed = true;
      if (words.length) animate(words, { y: ['112%', '0%'], duration: 1000, delay: stagger(38), ease: 'outExpo' });
    }));
  }
  return () => { watchers.forEach(stop => stop()); splits.forEach(split => split.revert()); };
}

/** Template cards are dealt onto the page one by one as they come into view. Cards already in view are left alone. */
export function dealCards(root: ParentNode): Cleanup {
  const watchers: Cleanup[] = [];
  const cards = all<HTMLElement>(root, '.template-card').filter(card => card.getBoundingClientRect().top > window.innerHeight * 0.88);
  cards.forEach((card, index) => {
    utils.set(card, { opacity: 0, y: 46 });
    watchers.push(onceVisible(card, () => {
      animate(card, { opacity: [0, 1], y: [46, 0], duration: 900, delay: (index % 3) * 90, ease: 'outExpo' });
    }));
  });
  return () => { watchers.forEach(stop => stop()); cards.forEach(card => utils.set(card, { opacity: 1, y: 0 })); };
}

/** Scroll-linked drift: two pages slide past each other, and the closing wordmark moves slower than the page. */
export function driftOnScroll(root: ParentNode): Cleanup {
  const animations: JSAnimation[] = [];
  const drift = (selector: string, from: number, to: number, scope: string): void => {
    const target = root.querySelector<HTMLElement>(selector);
    const section = root.querySelector<HTMLElement>(scope);
    if (!target || !section) return;
    animations.push(animate(target, { y: [from, to], ease: 'linear', autoplay: onScroll({ target: section, enter: 'bottom top', leave: 'top bottom', sync: true }) }));
  };
  drift('.custom-page-one', 54, -54, '.customization-showcase');
  drift('.custom-page-two', -30, 70, '.customization-showcase');
  drift('.final-word', -90, 30, '.landing-final');
  return () => animations.forEach(animation => animation.revert());
}

/** Buttons lean toward the cursor, a few pixels at most. Fine pointers only. */
export function magneticButtons(root: ParentNode): Cleanup {
  if (!finePointer()) return () => undefined;
  const cleanups: Cleanup[] = [];
  for (const button of all<HTMLElement>(root, '.landing-button, .flought-nav-cta')) {
    const lean = createAnimatable(button, { x: 500, y: 500, ease: 'out(3)' });
    const move = (event: PointerEvent): void => {
      const box = button.getBoundingClientRect();
      lean.x(Math.max(-10, Math.min(10, (event.clientX - box.left - box.width / 2) * 0.22)));
      lean.y(Math.max(-8, Math.min(8, (event.clientY - box.top - box.height / 2) * 0.28)));
    };
    const rest = (): void => { lean.x(0); lean.y(0); };
    button.addEventListener('pointermove', move);
    button.addEventListener('pointerleave', rest);
    cleanups.push(() => { button.removeEventListener('pointermove', move); button.removeEventListener('pointerleave', rest); lean.revert(); });
  }
  return () => cleanups.forEach(cleanup => cleanup());
}

/** Template thumbnails tilt toward the pointer in the gallery. Event delegation, because React re-renders the grid. */
export function tiltThumbnails(root: ParentNode): Cleanup {
  if (!finePointer()) return () => undefined;
  const grid = root.querySelector<HTMLElement>('.template-gallery');
  if (!grid) return () => undefined;
  let active: HTMLElement | undefined;
  let tilt: ReturnType<typeof createAnimatable> | undefined;
  const release = (): void => { tilt?.rotateX(0); tilt?.rotateY(0); active = undefined; };
  const move = (event: PointerEvent): void => {
    const thumbnail = (event.target as HTMLElement).closest<HTMLElement>('.template-thumbnail');
    if (!thumbnail) { if (active) release(); return; }
    if (thumbnail !== active) {
      release();
      active = thumbnail;
      tilt?.revert();
      tilt = createAnimatable(thumbnail, { rotateX: 500, rotateY: 500, ease: 'out(3)' });
    }
    const box = thumbnail.getBoundingClientRect();
    tilt!.rotateY(((event.clientX - box.left) / box.width - 0.5) * 9);
    tilt!.rotateX(-((event.clientY - box.top) / box.height - 0.5) * 7);
  };
  grid.addEventListener('pointermove', move);
  grid.addEventListener('pointerleave', release);
  return () => { grid.removeEventListener('pointermove', move); grid.removeEventListener('pointerleave', release); tilt?.revert(); };
}
