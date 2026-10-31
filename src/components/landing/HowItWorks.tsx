import type { ReactElement } from 'react';
import './how-it-works.css';

const STEPS = [
  { title: 'Pick a look', body: 'Start from a designed template that fits what you do.' },
  { title: 'Make it yours', body: 'Add your name, links and photos. Change the colors and type until it feels right.' },
  { title: 'Share it', body: 'Your page stays private until you publish. Then it lives at flought.com/yourname.' },
] as const;

/** Three plain steps and nothing else: no screenshots, no controls, no client code. */
export function HowItWorks(): ReactElement {
  return <section id="how-it-works" className="how landing-container" aria-labelledby="how-title" data-reveal>
    <h2 id="how-title">Three steps.<br />That is all.</h2>
    <ol className="how-steps">{STEPS.map((step, index) => <li key={step.title}>
      <span className="how-number" aria-hidden="true">0{index + 1}</span>
      <h3>{step.title}</h3>
      <p>{step.body}</p>
    </li>)}</ol>
  </section>;
}
