import { dealCards, driftOnScroll, magneticButtons, revealHeadings, tiltThumbnails } from './effects';
import { runHeroStage } from './hero';

/** Starts every landing animation. The page is complete and readable without it; this only adds movement. */
export function startLandingMotion(root: HTMLElement): () => void {
  const cleanups: Array<() => void> = [];
  const stage = root.querySelector<HTMLElement>('[data-hero-stage]');
  if (stage) cleanups.push(runHeroStage(stage));
  cleanups.push(revealHeadings(root), dealCards(root), driftOnScroll(root), magneticButtons(root), tiltThumbnails(root));
  root.dataset.motion = 'on';
  return () => {
    delete root.dataset.motion;
    cleanups.reverse().forEach(cleanup => cleanup());
  };
}
