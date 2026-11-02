import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { seedPageLayout } from '@/lib/studio/pageLayout';
import { FreeformLayoutControls } from './FreeformLayoutControls';

interface Props {
  profile: CreatorProfile; onChange: (profile: CreatorProfile, label?: string) => boolean | void;
  /** Server capability for freeform (version 2) layouts. Off by default. */
  builderLayout?: boolean; onNotice?: (message: string) => void;
}

export function CustomLayoutControls({ profile, onChange, builderLayout = false, onNotice }: Props): ReactElement {
  const enabled = profile.pageLayout?.enabled === true;
  const freeform = profile.pageLayout?.version === 2;
  const useTemplate = (): void => {
    if (!enabled || !profile.pageLayout) return;
    onChange({ ...profile, pageLayout: { ...profile.pageLayout, enabled: false } }, 'Template layout');
  };
  return <div className="studio-custom-layout">
    <fieldset className="studio-inline-options"><legend>Page layout</legend>
      <button type="button" aria-pressed={!enabled} onClick={useTemplate}>Template layout</button>
      <button type="button" aria-pressed={enabled} onClick={() => { if (!enabled) onChange(seedPageLayout(profile), 'Custom layout'); }}>Custom layout</button>
    </fieldset>
    <p className="studio-hint">{freeform
      ? 'Freeform placement keeps your content and where you placed it. Applying a template later changes the look to its style, so colours, cards and fonts may differ. Undo is available.'
      : 'Custom layout keeps your fonts, colours and header, and replaces the template layout. Arrange your sections in Content.'}</p>
    {enabled && !freeform && <button type="button" onClick={() => onChange(seedPageLayout(profile, 'blank'), 'Start blank layout')}>Start blank</button>}
    {enabled && !freeform && <p className="studio-hint">Start blank keeps all your content in one List section.</p>}
    <FreeformLayoutControls profile={profile} builderLayout={builderLayout} onNotice={onNotice} onChange={(next, label) => onChange(next, label) !== false} />
  </div>;
}
