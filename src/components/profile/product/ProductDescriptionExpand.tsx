'use client';

import { useState, type ReactElement } from 'react';

export function ProductDescriptionExpand({ text, disabled, controlId }: { text: string; disabled?: boolean; controlId: string }): ReactElement {
  const [open, setOpen] = useState(false);
  if (disabled) return <p className="product-description">{text}</p>;
  return <div className="product-description-wrap">
    <p id={controlId} className="product-description" data-clamped={open ? undefined : 'true'}>{text}</p>
    <button type="button" className="product-description-expand" aria-expanded={open} aria-controls={controlId}
      onClick={() => setOpen(value => !value)}>{open ? 'Show less' : 'Read more'}</button>
  </div>;
}
