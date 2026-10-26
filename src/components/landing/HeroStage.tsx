import type { CSSProperties, ReactElement } from 'react';
import { templateStudioHref, type TemplateId } from '@/lib/templates/catalog';
import './stage.css';

interface StageFrame {
  id: TemplateId;
  name: string;
  accent: string;
  page: string;
  alt: string;
}

// Real renderer captures of the finished template previews (see public/hero). The first frame ships as a small
// top-of-page crop so it paints fast; the full-length captures are fetched once the page has loaded.
export const HERO_FRAMES: readonly StageFrame[] = [
  { id: 'persona', name: 'Persona', accent: '#B4533A', page: '#F5F1E8', alt: 'The Persona template: a name, a portrait, a featured story and links.' },
  { id: 'frame', name: 'Frame', accent: '#C9B88F', page: '#121514', alt: 'The Frame template: a full-width photograph above a name and an image-led project list.' },
  { id: 'canvas', name: 'Canvas', accent: '#3155E7', page: '#F4F0D7', alt: 'The Canvas template: a bold name, outlined project tiles and colour blocks.' },
  { id: 'sound', name: 'Sound', accent: '#D4EF55', page: '#111313', alt: 'The Sound template: a record-sleeve title, release artwork and listening links.' },
  { id: 'press', name: 'Press', accent: '#AF3E34', page: '#F4ECE3', alt: 'The Press template: a serif masthead, a portrait, a press kit and selected coverage.' },
];

export function HeroStage(): ReactElement {
  const [first] = HERO_FRAMES;
  return <div className="hero-stage" data-hero-stage>
    {/* The poster is the largest thing on a phone screen: ask for it from the head instead of waiting for the parser. */}
    <link rel="preload" as="image" href={`/hero/${first.id}-start.webp`} fetchPriority="high" />
    <div className="stage-glows" aria-hidden="true">{HERO_FRAMES.map((frame, index) =>
      <span key={frame.id} className="stage-glow" data-glow={frame.id} data-active={index === 0 || undefined} style={{ '--glow': frame.accent } as CSSProperties} />)}</div>
    <div className="stage-rise"><div className="stage-device" data-device>
      <div className="device-bezel">
        <span className="device-island" aria-hidden="true" />
        <div className="device-screen" data-screen>{HERO_FRAMES.map((frame, index) =>
          <figure key={frame.id} className="stage-frame" data-frame={frame.id} data-active={index === 0 || undefined} aria-hidden={index === 0 ? undefined : true} style={{ '--page': frame.page } as CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized capture; the first frame is the only eager image */}
            <img src={index === 0 ? `/hero/${frame.id}-start.webp` : undefined} data-src={`/hero/${frame.id}.webp`} width={index === 0 ? 600 : 780} height={index === 0 ? 1262 : 3000} alt={frame.alt}
              decoding={index === 0 ? 'sync' : 'async'} fetchPriority={index === 0 ? 'high' : 'low'} draggable={false} />
          </figure>)}</div>
      </div>
    </div></div>
    <div className="stage-bar" data-stage-bar>
      <p className="stage-label"><span>Template</span><strong data-stage-name><span className="stage-name-item">{first.name}</span></strong></p>
      <a className="stage-use" href={templateStudioHref(first.id)} data-stage-use>Use this template</a>
      <div className="stage-controls" data-stage-controls>
        <div className="stage-dots" role="group" aria-label="Choose a template to preview">{HERO_FRAMES.map((frame, index) =>
          <button key={frame.id} type="button" aria-label={`Show ${frame.name}`} aria-pressed={index === 0} data-stage-dot={frame.id} data-name={frame.name} data-href={templateStudioHref(frame.id)} />)}</div>
        <button type="button" className="stage-pause" aria-pressed="false" data-stage-pause>Pause</button>
      </div>
    </div>
  </div>;
}
