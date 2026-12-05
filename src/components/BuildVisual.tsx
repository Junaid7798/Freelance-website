import type { ReactElement } from 'react';
import type { BuildItem } from '@/content/site';
import { BrowserFrame } from './BrowserFrame';
import { PrivateBuildCard } from './PrivateBuildCard';

interface BuildVisualProps {
  build: BuildItem;
  priority?: boolean;
  sizes?: string;
}

export function BuildVisual({ build, priority = false, sizes }: BuildVisualProps): ReactElement {
  if (!build.image) return <PrivateBuildCard />;
  return (
    <BrowserFrame
      src={build.image}
      alt={build.imageAlt}
      urlLabel={build.domainLabel}
      priority={priority}
      sizes={sizes}
    />
  );
}
