'use client';

import { useEffect, useRef, type ReactElement } from 'react';

/**
 * The only client code the template library needs for filtering. The chips filter by CSS alone; this island adds the
 * search box and keeps the result count and empty state in step with the chips and the search text. Cards stay server markup.
 */
export function TemplateSearch(): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const root = document.getElementById('templates');
    const field = input.current;
    const form = field?.form;
    if (!root || !field || !form) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('.template-wall-grid > li'));
    const count = root.querySelector('[data-template-count]');
    const apply = (): void => {
      const words = field.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      for (const item of items) item.hidden = !words.every(word => (item.dataset.search ?? '').includes(word));
      const visible = items.filter(item => !item.hidden && getComputedStyle(item).display !== 'none').length;
      root.dataset.empty = String(visible === 0);
      root.dataset.filtered = String(words.length > 0 || form.querySelector('input[type="radio"]:checked:not([id$="-all"])') !== null);
      if (count) count.textContent = visible === items.length ? `Showing all ${items.length} templates.` : `Showing ${visible} of ${items.length} templates.`;
    };
    const afterReset = (): void => { window.setTimeout(apply, 0); };
    const keepOnPage = (event: Event): void => event.preventDefault();
    form.addEventListener('change', apply);
    form.addEventListener('input', apply);
    form.addEventListener('reset', afterReset);
    form.addEventListener('submit', keepOnPage);
    apply();
    return () => {
      form.removeEventListener('change', apply);
      form.removeEventListener('input', apply);
      form.removeEventListener('reset', afterReset);
      form.removeEventListener('submit', keepOnPage);
    };
  }, []);
  return <div className="template-search">
    <label htmlFor="template-search-input">Search</label>
    <input ref={input} type="search" id="template-search-input" name="q" placeholder="Try “music”, “shop” or “warm”" autoComplete="off" enterKeyHint="search" />
    <noscript><style>{'.template-search{display:none}'}</style></noscript>
  </div>;
}
