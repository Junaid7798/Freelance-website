'use client';

import Image from 'next/image';
import { useState, type ReactElement } from 'react';
import { LandingIcon } from './LandingIcon';

const STEPS = [
  { title: 'Choose your starting point', short: 'Choose', description: 'A portfolio, a music page, a place for your business. Pick the structure that fits what you do.', detail: 'Find a direction that feels like you.', capture: 'choose', alt: 'Flought Studio with the template collection open' },
  { title: 'Put yourself in the picture', short: 'Personalize', description: 'Add your name, links and work. Find your colors, set your type, and preview your page as you go.', detail: 'Your name, your work, your voice.', capture: 'personalize', alt: 'Flought Studio with personal details and the page preview side by side' },
  { title: 'Ready when you are', short: 'Publish', description: 'Your changes stay in a private draft until you publish. Review the finished page, then choose when to share it.', detail: 'Preview. Then publish.', capture: 'preview', alt: 'A private creator page preview in Flought Studio before publication' },
] as const;

export function PublishingStory(): ReactElement {
  const [step, setStep] = useState(0);
  const selected = STEPS[step];
  return <section id="how-it-works" className="publishing-story" aria-labelledby="publishing-title">
    <div className="landing-container"><div className="section-intro"><div><h2 id="publishing-title">A page that<br /><span>comes together.</span></h2></div><p>A few good decisions. A little of your personality. A place you&apos;re proud to send people.</p></div>
      <div className="publishing-layout"><div className="publishing-steps" role="group" aria-label="Explore the three steps to publishing">{STEPS.map((item, index) => <button type="button" key={item.short} aria-pressed={step === index} aria-controls="publishing-demo" onClick={() => setStep(index)}>
        <span className="step-number">0{index + 1}</span><span><strong>{item.short}</strong><span>{item.title}</span></span><LandingIcon />
      </button>)}<a href="#templates" className="landing-text-link">Find your template <LandingIcon /></a></div>
        <div className="publishing-demo" id="publishing-demo"><div className="demo-heading"><span>Inside Flought Studio</span><span className="demo-draft">Private draft</span></div>
          <figure className="demo-capture"><Image key={selected.capture} src={`/showcase/premium/studio-${selected.capture}.webp`} alt={selected.alt} width={1440} height={1000} loading="lazy" sizes="(max-width: 759px) calc(100vw - 40px), (max-width: 1099px) 60vw, 744px" />
            <figcaption className="demo-caption" aria-live="polite" aria-atomic="true"><h3>{selected.detail}</h3><p>{selected.description}</p></figcaption>
          </figure>
          <div className="demo-footer"><span>Illustrative creator. No page is published in this demo.</span><button type="button" onClick={() => setStep((step + 1) % STEPS.length)}>{step === STEPS.length - 1 ? 'Start again' : 'Next step'} <LandingIcon kind="right" /></button></div>
        </div></div>
    </div>
  </section>;
}
