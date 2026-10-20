'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { creatorFontVariables } from '@/lib/fonts';
import { ArchetypeView } from '@/components/ArchetypeView';
import { SafeImage } from '@/components/SafeImage';

interface GalleryPreviewProps {
  profile: CreatorProfile;
  artwork: string;
  label: string;
}

export function GalleryPreview({ profile, artwork, label }: GalleryPreviewProps): ReactElement {
  const viewport = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const reveal = (): void => setVisible(true);
    if (!('IntersectionObserver' in window)) { reveal(); return; }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      reveal();
      observer.disconnect();
    }, { rootMargin: '250px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={viewport} className={`creator-font-scope gallery-canvas ${creatorFontVariables}`} tabIndex={0} role="region" aria-label={`${label} illustrative profile preview. Scroll to explore.`}>
      <div className="gallery-render" inert aria-hidden="true">
        {visible ? <ArchetypeView profile={profile} preview interactivePreview={false} /> : <div className="gallery-poster">
          <SafeImage src={artwork} alt="" width={640} height={640} sizes="(max-width: 768px) 88vw, (max-width: 1059px) 52vw, 420px" />
          <p>{profile.displayName}<span>A little world of their own.</span></p>
        </div>}
      </div>
    </div>
  );
}
