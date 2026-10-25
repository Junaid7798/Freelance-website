import type { ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { arrangementNeedsWideScreen, arrangementOptions } from '@/lib/studio/arrangements';
import { Select } from './Fields';

interface LayoutControlsProps { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void }

/** The one place to choose how content is arranged, how wide it is and how tightly it is spaced. */
export function LayoutControls({ theme, onChange }: LayoutControlsProps): ReactElement {
  const options = arrangementOptions(theme);
  const selected = theme.contentLayout || 'stack';
  return <div className="studio-layout-controls">
    <fieldset className="studio-arrangement-options"><legend>How your items are arranged</legend>
      {options.map(option => <button type="button" key={option.value} aria-pressed={selected === option.value} onClick={() => onChange({ contentLayout: option.value })}>
        <span className={`studio-arrangement-swatch arrangement-${option.value}`} aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="studio-arrangement-copy"><strong>{option.label}</strong><small>{option.description}</small></span>
      </button>)}
    </fieldset>
    <Select label="Page width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} />
    <Select label="Spacing between items" value={theme.density || 'comfortable'} options={[{ value: 'compact', label: 'Tight' }, { value: 'comfortable', label: 'Comfortable' }]} onChange={density => onChange({ density })} />
    {arrangementNeedsWideScreen(theme.contentLayout, theme.contentWidth) && <p className="studio-hint">Some of these choices (two columns, a wide page, magazine indents) only show on larger screens. Switch the preview to Wide to see them.</p>}
  </div>;
}
