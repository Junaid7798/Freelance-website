import type { ReactElement } from 'react';
import { BUILDS } from '@/content/site';
import { buildPageMetadata } from '@/lib/seo';
import { ProjectCard } from '@/components/ProjectCard';

export const metadata = buildPageMetadata({
  title: 'Work',
  description:
    'BrowserToolset, KhataLens, LocalFlow, and the earlier Flought page builder. Software designed and shipped by Junaid Khan.',
  path: '/work',
});

export default function WorkPage(): ReactElement {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-8 sm:py-16">
      <h1 className="font-display text-[clamp(2.6rem,6vw,4.8rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[var(--ink)]">
        Work
      </h1>
      <p className="mt-3 max-w-xl text-[18px] text-[var(--ink)] sm:text-[20px]">
        Live products, one private build, and one past product.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
        {BUILDS.map((build, index) => (
          <ProjectCard key={build.id} build={build} priority={index === 0} heading="h2" />
        ))}
      </div>
    </div>
  );
}
