'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type ReactElement } from 'react';
import { LandingIcon } from './LandingIcon';

const WALKTHROUGH_INTERVAL_MS = 2600;
const STEPS = [
  { title: 'Find a direction that feels like you.', short: 'Choose', description: 'A portfolio, a music page, a place for your business. Pick a starting point that fits what you do.', detail: 'A good place to begin.', capture: 'choose', alt: 'Flought Studio with the template collection open' },
  { title: 'Your words. Your colors. Your world.', short: 'Personalize', description: 'Add your name, links and work. Choose coordinated colors, set your type, and preview your page as you go.', detail: 'Make yourself at home.', capture: 'personalize', alt: 'Flought Studio with personal details and the page preview side by side' },
  { title: 'Share it when it feels right.', short: 'Publish', description: 'Your changes stay in a private draft until you publish. Review the finished page, then choose when to share it.', detail: 'The last word is yours.', capture: 'preview', alt: 'A private creator page preview in Flought Studio before publication' },
] as const;
type CaptureId = (typeof STEPS)[number]['capture'];

export function PublishingStory(): ReactElement {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failedCapture, setFailedCapture] = useState<CaptureId | null>(null);
  const selected = STEPS[step];
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = (): void => { if (preference.matches) setPlaying(false); };
    preference.addEventListener('change', stop);
    return () => preference.removeEventListener('change', stop);
  }, []);
  useEffect(() => {
    if (!playing || step === STEPS.length - 1) return;
    const timer = window.setTimeout(() => {
      const next = step + 1;
      setStep(next);
      if (next === STEPS.length - 1) setPlaying(false);
    }, WALKTHROUGH_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step]);
  const selectStep = (index: number): void => { setPlaying(false); setStep(index); };
  const togglePlayback = (): void => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (step === STEPS.length - 1) setStep(0);
    setPlaying(value => !value);
  };
  return <section id="how-it-works" className="publishing-story" aria-labelledby="publishing-title" data-reveal>
    <div className="landing-container">
      <div className="section-intro"><div><p className="landing-eyebrow">Less setting up. More being you.</p><h2 id="publishing-title">A few choices.<br /><em>A page of your own.</em></h2></div><p>From the first idea to the finished page. See how it comes together inside Flought Studio.</p></div>
      <div className="publishing-layout">
        <div className="publishing-steps" role="group" aria-label="Explore the three steps to publishing">
          {STEPS.map((item, index) => <button type="button" key={item.short} aria-pressed={step === index} aria-controls="publishing-demo" onClick={() => selectStep(index)}>
            <span className="step-number">0{index + 1}</span><span><strong>{item.short}</strong><span>{item.title}</span></span><LandingIcon />
          </button>)}
          <button type="button" className="walkthrough-play" onClick={togglePlayback} aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}><span className="walkthrough-symbol" aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>{playing ? 'Pause walkthrough' : 'Play the walkthrough'}</button>
          <div className="customization-tools" aria-label="Customization options"><span><i aria-hidden="true" />Colors</span><span><i aria-hidden="true" />Typography</span><span><i aria-hidden="true" />Layout</span><span><i aria-hidden="true" />Your images</span></div>
          <Link href="/templates" prefetch={false} className="landing-text-link">Browse the templates <LandingIcon /></Link>
        </div>
        <div className="publishing-demo" id="publishing-demo">
          <div className="demo-heading"><span>Inside Flought Studio</span><span className="demo-draft">Private draft</span></div>
          <figure className="demo-capture">{failedCapture === selected.capture
            ? <div className="demo-image-error" role="status"><p>The Studio image could not load. You can still explore the steps.</p><button type="button" onClick={() => setFailedCapture(null)}>Retry preview</button></div>
            : <Image key={selected.capture} src={`/showcase/premium/studio-${selected.capture}.webp?v=2`} alt={selected.alt} width={1440} height={1000} loading="lazy" sizes="(max-width: 759px) calc(100vw - 40px), (max-width: 1099px) 60vw, 744px" onError={() => { setFailedCapture(selected.capture); setPlaying(false); }} />}
            <figcaption className="demo-caption" aria-live="polite" aria-atomic="true"><h3>{selected.detail}</h3><p>{selected.description}</p></figcaption>
          </figure>
          <div className="demo-footer"><span>Step {step + 1} of {STEPS.length}</span><button type="button" aria-label="Next walkthrough step" onClick={() => selectStep((step + 1) % STEPS.length)}>{step === STEPS.length - 1 ? 'Start again' : 'Next step'} <LandingIcon kind="right" /></button></div>
        </div>
      </div>
    </div>
  </section>;
}
