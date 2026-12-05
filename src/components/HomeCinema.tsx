'use client';

import { useState, type ReactElement } from 'react';
import { BUILDS, HOME_COPY } from '@/content/site';
import { FilmFrame } from './FilmFrame';
import { TransitionLink } from './PageTransition';

export function HomeCinema(): ReactElement {
  const [active, setActive] = useState(0);
  const build = BUILDS[active] ?? BUILDS[0];

  return (
    <section className="border-t border-[var(--rule)]" aria-labelledby="selected-work-heading">
      <div className="mx-auto flex min-h-[100dvh] max-w-[1500px] flex-col px-4 py-8 sm:px-8 sm:py-10">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <p className="font-mono text-[13px] text-[var(--ink-secondary)]">02 / Work</p>
          <TransitionLink
            href="/work"
            className="text-[16px] text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent-text)]"
          >
            All work
          </TransitionLink>
        </div>
        <h2 id="selected-work-heading" className="sr-only">
          {HOME_COPY.work.headline}
        </h2>
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <FilmFrame build={build} priority={active === 0} />
          <p className="max-w-xl text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{build.oneLiner}</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--rule)] pt-4 md:grid-cols-4" role="tablist" aria-label="Selected work">
          {BUILDS.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActive(index)}
                className={`text-left ${selected ? 'text-[var(--ink)]' : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'}`}
              >
                <span className="block font-mono text-[12px] text-[var(--accent-text)]">0{index + 1}</span>
                <span className="font-serif text-[1.35rem] leading-none tracking-[-0.03em] sm:text-[1.6rem]">{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
