import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { seedPageLayout } from '@/lib/studio/pageLayout';

interface Props { profile: CreatorProfile; onChange: (profile: CreatorProfile, label?: string) => void }

export function CustomLayoutControls({ profile, onChange }: Props): ReactElement {
  const enabled = profile.pageLayout?.enabled === true;
  const useTemplate = (): void => {
    if (!enabled || !profile.pageLayout) return;
    onChange({ ...profile, pageLayout: { ...profile.pageLayout, enabled: false } }, 'Template layout');
  };
  return <div className="studio-custom-layout">
    <fieldset className="studio-inline-options"><legend>Page layout</legend>
      <button type="button" aria-pressed={!enabled} onClick={useTemplate}>Template layout</button>
      <button type="button" aria-pressed={enabled} onClick={() => { if (!enabled) onChange(seedPageLayout(profile), 'Custom layout'); }}>Custom layout</button>
    </fieldset>
    <p className="studio-hint">Custom layout keeps your fonts, colors and header, and replaces the template layout. Arrange your sections in Content.</p>
    {enabled && <button type="button" onClick={() => onChange(seedPageLayout(profile, 'blank'), 'Start blank layout')}>Start blank</button>}
    {enabled && <p className="studio-hint">Start blank keeps all your content in one List section.</p>}
  </div>;
}
