'use client';

import type { MouseEvent, ReactElement } from 'react';

export function SkipToContentLink(): ReactElement {
  function activate(event: MouseEvent<HTMLAnchorElement>): void {
    const target = document.getElementById('main-content');
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
    target.scrollIntoView({ block: 'start' });
  }

  return (
    <a className="flought-skip-link" href="#main-content" onClick={activate}>
      Skip to content
    </a>
  );
}
