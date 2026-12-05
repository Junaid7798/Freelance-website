import type { ReactElement } from 'react';
import type { BuildItem } from '@/content/site';
import { BuildVisual } from './BuildVisual';
import { TransitionLink } from './PageTransition';

export function ProjectCard({
  build,
  priority = false,
  heading = 'h3',
}: {
  build: BuildItem;
  priority?: boolean;
  heading?: 'h2' | 'h3';
}): ReactElement {
  const Title = heading;
  return (
    <article className="flex h-full flex-col">
      <TransitionLink href={`/work/${build.slug}`} className="group block focus:outline-none">
        <BuildVisual build={build} priority={priority} />
        <div className="mt-4 flex items-baseline justify-between gap-3">
          <Title className="font-display text-[1.35rem] font-semibold tracking-[-0.03em] text-[var(--ink)] group-hover:text-[var(--accent-text)] sm:text-[1.6rem]">
            {build.name}
          </Title>
          {build.isPastProduct ? (
            <span className="shrink-0 font-mono text-[13px] text-[var(--ink-secondary)]">Past</span>
          ) : null}
        </div>
        <p className="mt-1 text-[18px] leading-snug text-[var(--ink)]">{build.oneLiner}</p>
      </TransitionLink>
    </article>
  );
}
