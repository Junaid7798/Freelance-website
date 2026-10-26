import type { ReactElement } from 'react';

const FAN = [
  { id: 'frame', name: 'Frame' }, { id: 'canvas', name: 'Canvas' }, { id: 'persona', name: 'Persona' }, { id: 'sound', name: 'Sound' }, { id: 'press', name: 'Press' },
] as const;
const PALETTES = [
  { id: 'persona-start', name: 'Warm clay', swatch: '#B4533A' }, { id: 'persona-p1', name: 'Olive and linen', swatch: '#506B37' }, { id: 'persona-p2', name: 'Rose studio', swatch: '#A13D5B' },
] as const;

interface ShotProps { name: string; alt?: string }

function Shot({ name, alt = '' }: ShotProps): ReactElement {
  // eslint-disable-next-line @next/next/no-img-element -- fixed, pre-sized real-renderer captures
  return <img src={`/hero/${name}.webp`} alt={alt} loading="lazy" decoding="async" draggable={false} />;
}

function Device({ children }: { children: ReactElement | ReactElement[] }): ReactElement {
  return <div className="story-device"><div className="story-bezel"><span className="story-island" aria-hidden="true" /><div className="story-screen">{children}</div></div></div>;
}

/**
 * The right-hand side of "How it works": three scenes made from real renderer captures, one per step.
 * Only the active scene is shown; the others stay out of the accessibility tree.
 */
export function StoryStage({ step }: { step: number }): ReactElement {
  return <div className="story-stage" data-scene={step}>
    <div className="story-scene scene-choose" aria-hidden={step !== 0 || undefined} key={`choose-${step === 0}`}>
      <ul className="story-fan">{FAN.map(item => <li key={item.id} data-picked={item.id === 'persona' || undefined}>
        <span className="fan-card"><Shot name={item.id} /></span><span className="fan-name">{item.name}</span></li>)}</ul>
    </div>
    <div className="story-scene scene-personalize" aria-hidden={step !== 1 || undefined} key={`personalize-${step === 1}`}>
      <Device>{PALETTES.map((palette, index) => <span className="palette-shot" style={{ '--i': index } as React.CSSProperties} key={palette.id}><Shot name={palette.id} /></span>)}</Device>
      <ul className="story-swatches" aria-label="Color palettes">{PALETTES.map((palette, index) => <li key={palette.id} style={{ '--i': index, '--swatch': palette.swatch } as React.CSSProperties}>
        <span aria-hidden="true" />{palette.name}</li>)}</ul>
    </div>
    <div className="story-scene scene-publish" aria-hidden={step !== 2 || undefined} key={`publish-${step === 2}`}>
      <p className="story-address"><span className="address-live"><i aria-hidden="true" />Live</span><span className="address-text">flought.com/alexishart</span></p>
      <Device><Shot name="persona-start" alt="A finished Persona page, ready to share." /></Device>
    </div>
  </div>;
}
