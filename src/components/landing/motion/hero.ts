import { animate, createAnimatable, utils, type JSAnimation } from 'animejs';

const HOLD_MS = 1000;
const SCROLL_MS = 4800;
const WIPE_MS = 1100;
const WIPE_ORIGIN = '50% 96%';

function all<T extends Element>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

function imageReady(image: HTMLImageElement, timeout: number): Promise<void> {
  if (image.complete) return Promise.resolve();
  return new Promise(resolve => {
    const done = (): void => { window.clearTimeout(timer); resolve(); };
    const timer = window.setTimeout(done, timeout);
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', done, { once: true });
  });
}

/** Points a frame at its full-length capture. The first frame ships as a small crop and is upgraded just before it is next shown. */
function loadFrame(frame: HTMLElement): HTMLImageElement {
  const image = frame.querySelector('img') as HTMLImageElement;
  const full = image.dataset.src;
  if (full && !image.src.endsWith(full)) image.src = full;
  return image;
}

/**
 * Plays the hero phone: the active real-renderer capture scrolls like a visitor reading the page, then the next
 * template wipes in from the bottom edge. Resolves to a cleanup. Everything is transform/opacity/clip-path only.
 */
export function runHeroStage(stage: HTMLElement): () => void {
  const screen = stage.querySelector<HTMLElement>('[data-screen]');
  const device = stage.querySelector<HTMLElement>('[data-device]');
  const nameBox = stage.querySelector<HTMLElement>('[data-stage-name]');
  const use = stage.querySelector<HTMLAnchorElement>('[data-stage-use]');
  const pause = stage.querySelector<HTMLButtonElement>('[data-stage-pause]');
  const frames = all<HTMLElement>(stage, '[data-frame]');
  const glows = all<HTMLElement>(stage, '[data-glow]');
  const dots = all<HTMLButtonElement>(stage, '[data-stage-dot]');
  if (!screen || !device || !nameBox || !use || !pause || frames.length < 2) return () => undefined;

  let current = 0;
  let firstView = true;
  let userPaused = false;
  let inView = true;
  let disposed = false;
  let epoch = 0;
  let scrollAnimation: JSAnimation | undefined;
  let wipe: JSAnimation | undefined;
  let finishWipe: (() => void) | undefined;
  const live = new Set<JSAnimation>();
  const cleanups: Array<() => void> = [];

  const image = (index: number): HTMLImageElement => frames[index].querySelector('img') as HTMLImageElement;
  const running = (): boolean => !userPaused && inView && !document.hidden;
  const sync = (): void => {
    for (const animation of live) {
      if (animation.completed) { live.delete(animation); continue; }
      if (running()) animation.play(); else animation.pause();
    }
  };
  // Every animation this stage creates is tracked, so Pause and an off-screen stage really freeze the whole scene.
  const track = (animation: JSAnimation): JSAnimation => { live.add(animation); return animation; };

  function startScroll(index: number): void {
    // The very first view only drifts: its small crop is what painted the page, and swapping it for the long capture
    // would restart the page's largest-paint measurement. Every later visit scrolls the whole page.
    const intro = index === 0 && firstView;
    firstView = false;
    const travel = intro ? 36 : Math.max(0, image(index).offsetTop + image(index).offsetHeight - screen!.clientHeight);
    const mine = ++epoch;
    scrollAnimation = track(animate(image(index), {
      y: [0, -travel], duration: intro ? 2600 : SCROLL_MS, delay: intro ? 900 : HOLD_MS, ease: 'inOutSine',
      onComplete: () => { if (!disposed && mine === epoch) void goTo((index + 1) % frames.length); },
    }));
    sync();
  }

  function swapName(label: string): void {
    const previous = nameBox!.querySelector<HTMLElement>('.stage-name-item');
    const next = document.createElement('span');
    next.className = 'stage-name-item';
    next.textContent = label;
    nameBox!.append(next);
    utils.set(next, { y: '100%' });
    if (previous) {
      track(animate(previous, { y: '-100%', duration: 520, ease: 'outExpo', onComplete: () => previous.remove() }));
    }
    track(animate(next, { y: ['100%', '0%'], duration: 620, ease: 'outExpo' }));
  }

  async function goTo(target: number): Promise<void> {
    if (disposed || target === current) return;
    epoch += 1;
    if (scrollAnimation) { scrollAnimation.pause(); live.delete(scrollAnimation); }
    finishWipe?.();
    live.forEach(animation => animation.complete());
    const from = current;
    const incoming = frames[target];
    const incomingImage = loadFrame(incoming);
    await imageReady(incomingImage, 1800);
    if (disposed) return;

    current = target;
    frames[from].style.zIndex = '2';
    incoming.style.zIndex = '3';
    incoming.dataset.active = '';
    incoming.removeAttribute('aria-hidden');
    utils.set(incomingImage, { y: 0, scale: 1.1, transformOrigin: '50% 0%' });
    utils.set(incoming, { clipPath: `circle(0% at ${WIPE_ORIGIN})` });

    glows.forEach((glow, index) => { if (index === target) glow.dataset.active = ''; else glow.removeAttribute('data-active'); });
    dots.forEach((dot, index) => dot.setAttribute('aria-pressed', String(index === target)));
    const dot = dots[target];
    use!.href = dot.dataset.href ?? use!.href;
    use!.setAttribute('aria-label', `Use the ${dot.dataset.name ?? ''} template`);
    swapName(dot.dataset.name ?? '');

    const wipeEpoch = epoch;
    finishWipe = () => {
      finishWipe = undefined;
      wipe?.complete();
    };
    track(animate(incomingImage, { scale: [1.1, 1], duration: 1500, ease: 'outExpo' }));
    wipe = track(animate(incoming, {
      clipPath: [`circle(0% at ${WIPE_ORIGIN})`, `circle(150% at ${WIPE_ORIGIN})`], duration: WIPE_MS, ease: 'outExpo',
      onComplete: () => {
        frames[from].removeAttribute('data-active');
        frames[from].setAttribute('aria-hidden', 'true');
        frames[from].style.zIndex = '';
        utils.set(image(from), { y: 0, scale: 1 });
        incoming.style.zIndex = '';
        incoming.style.clipPath = 'none';
        finishWipe = undefined;
        if (!disposed && wipeEpoch === epoch) startScroll(target);
      },
    }));
    sync();
  }

  // Lean into the pointer: a slow, springy tilt that follows the cursor over the stage (mouse only).
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer) {
    const tilt = createAnimatable(device, { rotateX: 800, rotateY: 800, x: 800, y: 800, ease: 'out(3)' });
    const onMove = (event: PointerEvent): void => {
      const box = stage.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - 0.5;
      const py = (event.clientY - box.top) / box.height - 0.5;
      tilt.rotateY(px * 16); tilt.rotateX(-py * 11); tilt.x(px * 12); tilt.y(py * 10);
    };
    const onLeave = (): void => { tilt.rotateY(0); tilt.rotateX(0); tilt.x(0); tilt.y(0); };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    cleanups.push(() => { stage.removeEventListener('pointermove', onMove); stage.removeEventListener('pointerleave', onLeave); tilt.revert(); });
  }

  const onDot = (event: Event): void => {
    const dot = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-stage-dot]');
    if (dot) void goTo(dots.indexOf(dot));
  };
  const onPause = (): void => {
    userPaused = !userPaused;
    pause.setAttribute('aria-pressed', String(userPaused));
    pause.textContent = userPaused ? 'Play' : 'Pause';
    sync();
  };
  stage.addEventListener('click', onDot);
  pause.addEventListener('click', onPause);
  const observer = new IntersectionObserver(entries => { inView = entries.some(entry => entry.isIntersecting); sync(); }, { threshold: 0.15 });
  observer.observe(stage);
  const onVisibility = (): void => sync();
  document.addEventListener('visibilitychange', onVisibility);

  // The first frame is a small crop in the HTML. Fetch the other frames once the page is quiet, then begin.
  frames.slice(1).forEach(frame => loadFrame(frame));
  startScroll(0);

  return () => {
    disposed = true;
    live.forEach(animation => animation.revert());
    observer.disconnect();
    stage.removeEventListener('click', onDot);
    pause.removeEventListener('click', onPause);
    document.removeEventListener('visibilitychange', onVisibility);
    cleanups.forEach(cleanup => cleanup());
  };
}
