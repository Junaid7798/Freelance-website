'use client';

import type { ReactElement } from 'react';
import { Eye } from '@phosphor-icons/react/dist/csr/Eye';
import { GearSix } from '@phosphor-icons/react/dist/csr/GearSix';
import { Palette } from '@phosphor-icons/react/dist/csr/Palette';
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple';
import type { EditorTab, StudioView } from '@/lib/studio/studioTypes';

/** The names people see. The ids stay what the controller and saved state already use. */
export const TAB_LABELS: Record<EditorTab, string> = { Content: 'Content', Appearance: 'Design', Settings: 'Settings' };
export const TAB_ICONS = { Content: PencilSimple, Appearance: Palette, Settings: GearSix } as const;

/**
 * The phone and tablet navigation: the three editor sections and a Preview, always within thumb reach.
 * Desktop shows the sections as tabs above the editor and the preview beside it, so this bar is hidden there.
 */
export function StudioDock({ tab, view, onTab, onView }: { tab: EditorTab; view: StudioView; onTab: (tab: EditorTab) => void; onView: (view: StudioView) => void }): ReactElement {
  const tabs: EditorTab[] = ['Content', 'Appearance', 'Settings'];
  return <nav className="studio-dock" aria-label="Studio sections">
    {tabs.map(item => {
      const Icon = TAB_ICONS[item];
      return <button type="button" key={item} aria-pressed={view === 'edit' && tab === item} onClick={() => { onTab(item); onView('edit'); }}><Icon size={22} aria-hidden="true" /><span>{TAB_LABELS[item]}</span></button>;
    })}
    <button type="button" aria-pressed={view === 'preview'} onClick={() => onView('preview')}><Eye size={22} aria-hidden="true" /><span>Preview</span></button>
  </nav>;
}
