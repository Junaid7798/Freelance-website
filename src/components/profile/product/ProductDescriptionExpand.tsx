'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { descriptionOverflows } from '@/lib/shop/presentation';

export function ProductDescriptionExpand({ text, disabled, controlId, initiallyExpandable = false }: {
  text: string; disabled?: boolean; controlId: string; initiallyExpandable?: boolean;
}): ReactElement {
  const copy = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(initiallyExpandable);
  useEffect(() => {
    const node = copy.current;
    if (!node || open) return;
    const measure = (): void => setOverflows(current => current || descriptionOverflows(node));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [open, text]);
  if (disabled) return <p className="product-description">{text}</p>;
  return <div className="product-description-wrap">
    <p ref={copy} id={controlId} className="product-description" data-clamped={open ? undefined : 'true'}>{text}</p>
    {overflows && <button type="button" className="product-description-expand" aria-expanded={open} aria-controls={controlId}
      onClick={() => setOpen(value => !value)}>{open ? 'Show less' : 'Read more'}</button>}
  </div>;
}
