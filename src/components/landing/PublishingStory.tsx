'use client';

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { LandingIcon } from './LandingIcon';
import { StoryStage } from './StoryStage';
import './story.css';

const STEPS = [
  { title: 'Choose your starting point', short: 'Choose', description: 'A portfolio, a music page, a place for your business. Pick the structure that fits what you do.', detail: 'Find a direction that feels like you.' },
  { title: 'Put yourself in the picture', short: 'Personalize', description: 'Add your name, links and work. Find your colors, set your type, and preview your page as you go.', detail: 'Your name, your work, your voice.' },
  { title: 'Ready when you are', short: 'Publish', description: 'Your changes stay in a private draft until you publish. Review the finished page, then choose when to share it.', detail: 'Preview. Then publish.' },
] as const;

const SCRUB_QUERY = '(min-width: 1024px) and (min-height: 820px) and (prefers-reduced-motion: no-preference)';

/**
 * On a large screen the section pins and the three steps follow the scroll, so the story plays as you read down the page.
 * Everywhere else, and for anyone who prefers less motion, the steps are plain buttons.
 */
export function PublishingStory(): ReactElement {
  const [step, setStep] = useState(0);
  const section = useRef<HTMLElement>(null);
  const scrubbing = useRef(false);
  const selected = STEPS[step];

  const choose = useCallback((index: number): void => {
    const node = section.current;
    if (scrubbing.current && node) {
      const span = node.offsetHeight - window.innerHeight;
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + span * ((index + 0.5) / STEPS.length), behavior: 'smooth' });
      return;
    }
    setStep(index);
  }, []);

  useEffect(() => {
    const node = section.current;
    if (!node) return undefined;
    const query = window.matchMedia(SCRUB_QUERY);
    let frame = 0;
    let last = 0;
    const update = (): void => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
      const scaled = Math.min(STEPS.length - 0.001, progress * STEPS.length);
      const index = Math.floor(scaled);
      node.style.setProperty('--step-progress', (scaled - index).toFixed(3));
      if (index !== last) { last = index; setStep(index); }
    };
    const onScroll = (): void => { if (!frame) frame = window.requestAnimationFrame(update); };
    const apply = (): void => {
      scrubbing.current = query.matches;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (query.matches) {
        node.dataset.scrub = '';
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        update();
      } else {
        delete node.dataset.scrub;
        node.style.removeProperty('--step-progress');
      }
    };
    apply();
    query.addEventListener('change', apply);
    return () => {
      query.removeEventListener('change', apply);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <section id="how-it-works" className="publishing-story" aria-labelledby="publishing-title" ref={section}>
    <div className="publishing-pin"><div className="landing-container"><div className="section-intro"><div><h2 id="publishing-title" data-split>A page that<br /><span className="accent">comes together.</span></h2></div><p>A few good decisions. A little of your personality. A place you&apos;re proud to send people.</p></div>
      <div className="publishing-layout"><div className="publishing-steps" role="group" aria-label="Explore the three steps to publishing">{STEPS.map((item, index) => <button type="button" key={item.short} aria-pressed={step === index} aria-controls="publishing-demo" onClick={() => choose(index)}>
        <span className="step-number">{index + 1}</span><span><strong>{item.short}</strong><span>{item.title}</span></span><LandingIcon />
      </button>)}<a href="#templates" className="landing-text-link">Find your template <LandingIcon /></a></div>
        <div className="publishing-demo" id="publishing-demo"><div className="demo-heading"><span>From first look to live</span><span className="demo-draft">{step === 2 ? 'Ready to share' : 'Private draft'}</span></div>
          <figure className="demo-capture"><StoryStage step={step} />
            <figcaption className="demo-caption" aria-live="polite" aria-atomic="true"><h3>{selected.detail}</h3><p>{selected.description}</p></figcaption>
          </figure>
          <div className="demo-footer"><span>Illustrative creator. No page is published in this demo.</span><button type="button" onClick={() => choose((step + 1) % STEPS.length)}>{step === STEPS.length - 1 ? 'Start again' : 'Next step'} <LandingIcon kind="right" /></button></div>
        </div></div>
    </div></div>
  </section>;
}
