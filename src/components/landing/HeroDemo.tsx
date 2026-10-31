'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactElement, type ReactNode } from 'react';
import { HERO_IDENTITY, HERO_STYLES, type HeroTemplateId } from '@/lib/templates/heroSelection';
import { LandingIcon } from './LandingIcon';

/** The same example page in four real looks. The whole hero settles on each look's colour. */
const TINTS: Record<HeroTemplateId, string> = { persona: '#E6B896', frame: '#A9BACB', journal: '#E2B3AA', sound: '#CBEB2E' };
const CYCLE_MS = 3400;
const MAX_AUTO_STEPS = 6;

/**
 * The hero: one real page in four looks on a full-bleed field that takes the look's colour. The look changes by itself
 * a few times, stops for good as soon as the visitor touches anything, follows a mouse with a small tilt and parallax,
 * and shows the address they type on the page's URL. The claim form is plain HTML (a GET to Studio) and works without
 * this script.
 */
export function HeroDemo({ copy, note }: { readonly copy: ReactNode; readonly note: ReactNode }): ReactElement {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [handle, setHandle] = useState('');
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let steps = 0;
    const timer = window.setInterval(() => {
      steps += 1;
      setIndex(current => (current + 1) % HERO_STYLES.length);
      if (steps >= MAX_AUTO_STEPS) window.clearInterval(timer);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [auto]);
  const look = HERO_STYLES[index];
  const choose = (next: number): void => { setAuto(false); setIndex(next); };
  // Touch and reduced-motion visitors get a still phone; a mouse moves the layers a few degrees and pixels.
  const move = (event: PointerEvent<HTMLElement>): void => {
    if (event.pointerType !== 'mouse' || !root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) - 0.5;
    const y = ((event.clientY - box.top) / box.height) - 0.5;
    root.current.style.setProperty('--ry', `${x * 10}deg`);
    root.current.style.setProperty('--rx', `${-y * 6}deg`);
    root.current.style.setProperty('--px', `${x * -18}px`);
  };
  const settle = (): void => { for (const name of ['--rx', '--ry', '--px']) root.current?.style.removeProperty(name); };
  const address = handle.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 30);
  return <section className="hero" ref={root} style={{ '--tint': TINTS[look.id] } as CSSProperties} aria-labelledby="landing-title" onPointerMove={move} onPointerLeave={settle}>
    <div className="hero-grain" aria-hidden="true" />
    <div className="hero-inner landing-container">
      <div className="hero-copy">
        {copy}
        <form className="hero-claim" action="/studio" method="get" onFocus={() => setAuto(false)}>
          <input type="hidden" name="new" value="1" />
          <label className="hero-claim-field"><span aria-hidden="true">flought.com/</span>
            <input name="handle" type="text" placeholder="yourname" aria-label="Your page address, flought.com/" value={handle} onChange={event => setHandle(event.target.value)}
              maxLength={60} pattern="[A-Za-z0-9._\-]{1,60}" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" /></label>
          <button type="submit" className="landing-button hero-claim-button">Claim your page <LandingIcon /></button>
        </form>
        <div className="hero-looks" role="group" aria-label="Try a look">
          <span>Try a look</span>
          {HERO_STYLES.map((style, position) => <button type="button" key={style.id} aria-pressed={position === index} onClick={() => choose(position)}>
            <i aria-hidden="true" style={{ background: TINTS[style.id] }} />{style.name}</button>)}
        </div>
        {note}
      </div>
      <div className="hero-stage" onPointerEnter={() => setAuto(false)}>
        <p className="hero-url" aria-hidden="true">flought.com/<b>{address || 'yourname'}</b></p>
        <div className="hero-phone">
          {HERO_STYLES.map((style, position) => <Image key={style.id} className="hero-shot" data-active={position === index} src={`/showcase/hero/${style.id}.webp`} width={780} height={1300}
            alt={position === index ? `${HERO_IDENTITY.displayName}'s example page in the ${style.name} look` : ''} aria-hidden={position !== index} unoptimized
            loading="eager" fetchPriority={position === 0 ? 'high' : 'low'} sizes="(max-width: 899px) 70vw, 420px" />)}
        </div>
      </div>
    </div>
  </section>;
}

export function HeroAside({ count }: { readonly count: number }): ReactElement {
  return <p className="hero-aside"><Link href="/templates" prefetch={false}>Browse all {count} templates <LandingIcon /></Link><span>Example page. Name and photo are made up.</span></p>;
}
