'use client';

import { useEffect } from 'react';

export function LandingMotion(): null {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.landing-page');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!root || preference.matches || typeof window.IntersectionObserver !== 'function') return;
    const targets = root.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-visible', 'true');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.06 });
    for (const target of targets) {
      target.dataset.revealReady = 'true';
      if (target.getBoundingClientRect().top < window.innerHeight) target.dataset.visible = 'true';
      else observer.observe(target);
    }
    const disable = (): void => {
      root.classList.remove('landing-motion-ready');
      observer.disconnect();
    };
    root.classList.add('landing-motion-ready');
    preference.addEventListener('change', disable);
    return () => {
      disable();
      preference.removeEventListener('change', disable);
    };
  }, []);
  return null;
}
