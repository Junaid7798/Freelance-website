import type { ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { arrangementNeedsWideScreen, arrangementOptions } from '@/lib/studio/arrangements';
import { Select } from './Fields';
import { slot, styleShown, type StyleVisible } from './StyleSlot';

interface LayoutControlsProps { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; visible?: StyleVisible }

/** The one place to choose how content is arranged, how wide it is and how tightly it is spaced. */
export function LayoutControls({ theme, onChange, visible }: LayoutControlsProps): ReactElement | null {
  if (!['layout-arrangement', 'layout-width', 'layout-spacing'].some(id => styleShown(visible, id))) return null;
  const options = arrangementOptions(theme);
  const selected = theme.contentLayout || 'stack';
  return <div className="studio-layout-controls">
    {slot(visible, 'layout-arrangement', <fieldset className="studio-arrangement-options"><legend>How your items are arranged</legend>
      {options.map(option => <button type="button" key={option.value} aria-pressed={selected === option.value} onClick={() => onChange({ contentLayout: option.value })}>
        <span className={`studio-arrangement-swatch arrangement-${option.value}`} aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="studio-arrangement-copy"><strong>{option.label}</strong><small>{option.description}</small></span>
      </button>)}
    </fieldset>)}
    {slot(visible, 'layout-width', <Select label="Page width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} />)}
    {slot(visible, 'layout-spacing', <Select label="Spacing between items" value={theme.density || 'comfortable'} options={[{ value: 'compact', label: 'Tight' }, { value: 'comfortable', label: 'Comfortable' }]} onChange={density => onChange({ density })} />)}
    {(styleShown(visible, 'layout-arrangement') || styleShown(visible, 'layout-width')) && arrangementNeedsWideScreen(theme.contentLayout, theme.contentWidth) && <p className="studio-hint">Some of these choices (two columns, a wide page, magazine indents) only show on larger screens. Switch the preview to Wide to see them.</p>}
  </div>;
}
