'use client';

import { useId, useMemo, useState, type ReactElement } from 'react';
import { FONT_OPTIONS, type FontOption } from '@/lib/themeCatalog';
import type { FontId } from '@/lib/types';

const CATEGORIES: readonly { id: FontOption['category'] | 'all'; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'sans', label: 'Sans' }, { id: 'serif', label: 'Serif' }, { id: 'display', label: 'Display' }, { id: 'script', label: 'Script' }, { id: 'mono', label: 'Mono' },
];

/**
 * A font chooser that shows every typeface in itself: search, filter by kind, and see your own words in each one before you pick.
 * The closed state is one button that already previews the current choice.
 */
export function FontPicker({ label, value, sample, onChange }: { readonly label: string; readonly value: FontId; readonly sample: string; readonly onChange: (id: FontId) => void }): ReactElement {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FontOption['category'] | 'all'>('all');
  const panelId = useId();
  const current = FONT_OPTIONS.find(font => font.id === value) ?? FONT_OPTIONS[0];
  const shown = useMemo(() => {
    const words = query.trim().toLocaleLowerCase();
    return FONT_OPTIONS.filter(font => (category === 'all' || font.category === category) && (!words || font.name.toLocaleLowerCase().includes(words)));
  }, [query, category]);
  return <div className="studio-fontpicker">
    <span className="studio-fontpicker-label">{label}</span>
    <button type="button" className="studio-fontpicker-trigger" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(next => !next)}>
      <span className="studio-fontpicker-sample" style={{ fontFamily: current.cssFamily }}>{sample}</span>
      <span className="studio-fontpicker-name">{current.name}<small>{FONT_OPTIONS.length} typefaces</small></span>
    </button>
    {open && <div className="studio-fontpicker-panel" id={panelId}>
      <input type="search" className="studio-fontpicker-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search typefaces" aria-label={`Search ${label.toLocaleLowerCase()} typefaces`} autoComplete="off" />
      <div className="studio-fontpicker-kinds" role="group" aria-label="Kind of typeface">
        {CATEGORIES.map(item => <button type="button" key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</button>)}
      </div>
      <ul className="studio-fontpicker-list">
        {shown.map(font => <li key={font.id}>
          <button type="button" aria-pressed={font.id === value} onClick={() => { onChange(font.id); setOpen(false); }}>
            <span className="studio-fontpicker-sample" style={{ fontFamily: font.cssFamily }}>{sample}</span>
            <span className="studio-fontpicker-name">{font.name}<small>{font.category}</small></span>
          </button>
        </li>)}
        {shown.length === 0 && <li className="studio-fontpicker-empty">No typeface matches. Clear the search to see all {FONT_OPTIONS.length}.</li>}
      </ul>
    </div>}
  </div>;
}
