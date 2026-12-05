import type { ReactElement } from 'react';
import { BUILDS } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { FilmFrame } from '@/components/FilmFrame';
import { TransitionLink } from '@/components/PageTransition';

export const metadata = buildPageMetadata({
  title: 'Work',
  description:
    'BrowserToolset, KhataLens, LocalFlow, and the earlier Flought page builder. Software designed and shipped by Junaid Khan.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-8 sm:py-20">
      <p className="font-mono text-[13px] text-[var(--ink-secondary)]">Work</p>
      <h1 className="mt-2 max-w-[12ch] font-serif text-[clamp(3.4rem,8vw,7rem)] font-normal leading-[0.84] tracking-[-0.035em] text-[var(--ink)]">
        Selected work
      </h1>
      <p className="mt-4 max-w-xl text-[18px] text-[var(--ink)] sm:text-[20px]">
        Live products, one private build, and one past product.
      </p>
      <div className="mt-14 space-y-20">
        {BUILDS.map((build, index) => (
          <TransitionLink key={build.id} href={`/work/${build.slug}`} className="block">
            <FilmFrame build={build} priority={index === 0} />
            <p className="max-w-xl text-[18px] leading-snug text-[var(--ink)] sm:text-[20px]">{build.oneLiner}</p>
          </TransitionLink>
        ))}
      </div>
    </div>
  );
}
