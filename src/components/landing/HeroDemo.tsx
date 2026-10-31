'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactElement, type ReactNode } from 'react';
import { HERO_IDENTITY, HERO_STYLES, type HeroTemplateId } from '@/lib/templates/heroSelection';
import { LandingIcon } from './LandingIcon';

/** The same example page in four real looks. The tint is the colour the stage settles on for each look. */
const TINTS: Record<HeroTemplateId, string> = { persona: '#EBD9C6', frame: '#C9D3DD', journal: '#E6CFC9', sound: '#D6EE4F' };
const CYCLE_MS = 3400;
const MAX_AUTO_STEPS = 6;

/**
 * The hero's one interactive demo: a real capture of a single page in four looks. The look changes by itself a few
 * times, stops for good as soon as the visitor touches anything, and the address they type appears on the page's URL.
 * The claim form is plain HTML (a GET to Studio) and works without this script.
 */
export function HeroDemo({ copy, note }: { readonly copy: ReactNode; readonly note: ReactNode }): ReactElement {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [handle, setHandle] = useState('');
  const phone = useRef<HTMLDivElement>(null);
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
  // A small tilt that follows a mouse. Touch and reduced-motion visitors get a still phone.
  const tilt = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== 'mouse' || !phone.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    phone.current.style.setProperty('--ry', `${(((event.clientX - box.left) / box.width) - 0.5) * 10}deg`);
    phone.current.style.setProperty('--rx', `${(0.5 - ((event.clientY - box.top) / box.height)) * 6}deg`);
  };
  const settle = (): void => { phone.current?.style.removeProperty('--ry'); phone.current?.style.removeProperty('--rx'); };
  const address = handle.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 30);
  return <div className="hero-demo">
    <div className="hero-copy">
      {copy}
      <form className="hero-claim" action="/studio" method="get" onFocus={() => setAuto(false)}>
        <input type="hidden" name="new" value="1" />
        <label className="hero-claim-field"><span aria-hidden="true">flought.com/</span>
          <input name="handle" type="text" placeholder="yourname" aria-label="Your page address, flought.com/" value={handle} onChange={event => setHandle(event.target.value)}
            maxLength={60} pattern="[A-Za-z0-9._\-]{1,60}" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" /></label>
        <button type="submit" className="landing-button hero-claim-button">Claim your page <LandingIcon /></button>
      </form>
      {note}
    </div>
    <div className="hero-stage" style={{ '--tint': TINTS[look.id] } as CSSProperties} onPointerEnter={() => setAuto(false)} onPointerMove={tilt} onPointerLeave={settle}>
      <p className="hero-url" aria-hidden="true">flought.com/<b>{address || 'yourname'}</b></p>
      <div className="hero-phone" ref={phone}>
        {HERO_STYLES.map((style, position) => <Image key={style.id} className="hero-shot" data-active={position === index} src={`/showcase/hero/${style.id}.webp`} width={780} height={1300}
          alt={position === index ? `${HERO_IDENTITY.displayName}'s example page in the ${style.name} look` : ''} aria-hidden={position !== index} unoptimized
          loading="eager" fetchPriority={position === 0 ? 'high' : 'low'} sizes="(max-width: 899px) 70vw, 340px" />)}
      </div>
      <div className="hero-looks" role="group" aria-label="Try a look">
        {HERO_STYLES.map((style, position) => <button type="button" key={style.id} aria-pressed={position === index} onClick={() => choose(position)}>{style.name}</button>)}
      </div>
      <p className="hero-caption">Example page. Name and photo are made up.</p>
    </div>
  </div>;
}

export function HeroAside({ count }: { readonly count: number }): ReactElement {
  return <p className="hero-aside"><Link href="/templates" prefetch={false}>Browse all {count} templates <LandingIcon /></Link></p>;
}
