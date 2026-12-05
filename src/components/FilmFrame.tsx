'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import Image from 'next/image';
import { useReducedMotion } from 'motion/react';
import type { BuildItem } from '@/content/site';
import { SignalWave } from './SignalWave';

const FILMS: Record<string, { webm: string; mp4: string }> = {
  browsertoolset: { webm: '/work/browsertoolset.webm', mp4: '/work/browsertoolset.mp4' },
  khatalens: { webm: '/work/khatalens.webm', mp4: '/work/khatalens.mp4' },
};

export function FilmFrame({
  build,
  priority = false,
}: {
  build: BuildItem;
  priority?: boolean;
}): ReactElement {
  const reduce = useReducedMotion();
  const tiltRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const film = FILMS[build.id];

  useEffect(() => {
    const node = tiltRef.current;
    if (!node || reduce) return;
    const fine = window.matchMedia('(pointer: fine)');
    if (!fine.matches) return;

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      node.style.transform = `rotateX(${(-py * 4).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg)`;
    };
    const onLeave = () => {
      node.style.transform = 'rotateX(0deg) rotateY(0deg)';
    };
    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
    };
  }, [reduce, build.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !film || failed || reduce) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void video.play().catch(() => setFailed(true));
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [film, failed, reduce, build.id]);

  return (
    <figure className="relative pb-10 sm:pb-14">
      <div className="[perspective:1400px]">
        <div
          ref={tiltRef}
          className="transition-transform duration-300 ease-out will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            data-cursor="view"
            data-cursor-label="View"
            className="overflow-hidden rounded-[1.4rem] bg-[var(--ink)] p-2 shadow-[0_40px_80px_-36px_rgba(14,14,14,0.55)] sm:p-3"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-[1rem] bg-[var(--ink)]">
              {build.id === 'localflow' ? (
                <SignalWave />
              ) : film && !failed && !reduce ? (
                <video
                  key={build.id}
                  ref={videoRef}
                  poster={build.image ?? undefined}
                  muted
                  loop
                  playsInline
                  preload="none"
                  onError={() => setFailed(true)}
                  className="h-full w-full object-cover object-top"
                >
                  <source src={film.webm} type="video/webm" />
                  <source src={film.mp4} type="video/mp4" />
                </video>
              ) : build.image ? (
                <Image
                  src={build.image}
                  alt={build.imageAlt}
                  fill
                  priority={priority}
                  sizes="(max-width: 900px) 100vw, 80vw"
                  className={`object-cover object-top ${reduce ? '' : 'kenburns'}`}
                />
              ) : (
                <SignalWave />
              )}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="pointer-events-none absolute bottom-0 left-0 max-w-[14ch] bg-[var(--bg)] pr-4 font-serif text-[clamp(2.8rem,6vw,5.6rem)] leading-[0.82] tracking-[-0.03em] text-[var(--ink)]">
        {build.name}
      </figcaption>
    </figure>
  );
}
