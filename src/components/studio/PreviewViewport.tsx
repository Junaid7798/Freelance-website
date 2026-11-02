'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEventHandler, type ReactElement, type ReactNode } from 'react';

type PreviewSize = 'phone' | 'wide';
/** Width the page is laid out at in the Wide preview, so two-column and wide layouts appear. */
const WIDE_PAGE_WIDTH = 760;

/** The preview frame with a Phone / Wide switch. Wide lays the page out on a larger screen and scales it to fit. The surface handlers hear clicks anywhere on the rendered page. */
export function PreviewViewport({ children, onSurfaceClick, onSurfaceClickCapture, quiet = false }: Readonly<{ children: ReactNode; onSurfaceClick?: MouseEventHandler<HTMLElement>; onSurfaceClickCapture?: MouseEventHandler<HTMLElement>; quiet?: boolean }>): ReactElement {
  const [size, setSize] = useState<PreviewSize>('phone');
  const [scale, setScale] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = viewport.current;
    if (size !== 'wide' || !node) return;
    const measure = (): void => setScale(Math.min(1, node.clientWidth / WIDE_PAGE_WIDTH));
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [size]);
  return <>
    <div className="studio-preview-size" role="group" aria-label="Preview size">
      <button type="button" aria-pressed={size === 'phone'} onClick={() => setSize('phone')}>Phone</button>
      <button type="button" aria-pressed={size === 'wide'} onClick={() => setSize('wide')}>Wide</button>
    </div>
    {size === 'wide' && <p className="studio-preview-size-note">Wide shows your page on a tablet or computer, scaled down to fit.</p>}
    <div className="studio-responsive-frame" data-size={size}>
      <div className="studio-preview-viewport" ref={viewport}>
        <div className="studio-preview-wide" role="presentation" data-design-select={onSurfaceClick ? '' : undefined} data-quiet={quiet || undefined} onClick={onSurfaceClick} onClickCapture={onSurfaceClickCapture} style={size === 'wide' ? { width: WIDE_PAGE_WIDTH, zoom: scale, '--studio-preview-zoom': scale } as CSSProperties : undefined}>{children}</div>
      </div>
    </div>
  </>;
}
