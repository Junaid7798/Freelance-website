import type { ReactElement } from 'react';
import Image from 'next/image';

export function AccountProductCanvas(): ReactElement {
  return <aside className="account-canvas" aria-label="Illustrative creator page preview">
    <div className="account-canvas-topline"><span>YOUR PAGE, YOUR WAY</span><span>ILLUSTRATIVE PREVIEW</span></div>
    <div className="account-canvas-frame"><Image src="/templates/persona.webp" alt="Illustrative Persona page for Mika Park" width={780} height={1300}
      sizes="(max-width: 820px) calc(100vw - 68px), (max-width: 1440px) 50vw, 600px" /></div>
    <p className="account-canvas-caption">A home for everything you make.</p>
  </aside>;
}
