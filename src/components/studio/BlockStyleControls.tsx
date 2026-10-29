import type { ReactElement } from 'react';
import type { BlockStyle } from '@/lib/creatorAppearanceTypes';
import type { CreatorProfile, ProfileBlock } from '@/lib/types';
import { blockStyleOf, commitBlockStyle, type AppearanceCommit, type StylePatch } from '@/lib/studio/appearanceStyle';
import { contrastWarning } from './appearanceContrast';
import { AppearanceColorControl } from './AppearanceColorControl';
import { Select } from './Fields';

interface Props {
  profile: CreatorProfile;
  block: ProfileBlock;
  onCommit: AppearanceCommit;
  onError: (message: string) => void;
}

const INHERIT = { value: '', label: 'Default' } as const;
const SURFACES = [INHERIT, { value: 'none', label: 'None' }, { value: 'tint', label: 'Tint' }, { value: 'card', label: 'Card' }, { value: 'inverse', label: 'Inverse' }, { value: 'outline', label: 'Outline' }] as const;
const RADII = [INHERIT, { value: 'none', label: 'Square' }, { value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }, { value: 'pill', label: 'Pill' }] as const;
const PADDING = [INHERIT, { value: 'none', label: 'None' }, { value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }] as const;

/**
 * The one contextual Style inspector for the selected block. Every change is a single guarded history entry (like a placement
 * edit), so undo, redo and recovery need nothing special. Presets and header styles are supported by the data model but have no UI yet.
 */
export function BlockStyleControls({ profile, block, onCommit, onError }: Props): ReactElement | null {
  const layout = profile.pageLayout;
  if (layout?.version !== 2 || !layout.enabled) return null;
  const style = blockStyleOf(profile, block.id);
  const styled = Object.keys(style).length > 0;
  const warning = contrastWarning(profile, style);
  const apply = (patch: StylePatch<BlockStyle> | null): void => { commitBlockStyle(profile, block.id, patch, onCommit, onError); };
  return <details className="studio-block-style">
    <summary>Style</summary>
    <div className="studio-block-style-fields">
      <Select label="Surface" value={style.surface ?? ''} options={SURFACES} onChange={value => apply({ surface: value === '' ? undefined : value })} />
      <AppearanceColorControl label="Fill" value={style.fill} onChange={fill => apply({ fill })} />
      <AppearanceColorControl label="Text colour" value={style.ink} onChange={ink => apply({ ink })} />
      <Select label="Corner radius" value={style.radius ?? ''} options={RADII} onChange={value => apply({ radius: value === '' ? undefined : value })} />
      <Select label="Padding" value={style.padding ?? ''} options={PADDING} onChange={value => apply({ padding: value === '' ? undefined : value })} />
      {warning && <p className="studio-hint studio-contrast-warning" role="status">{warning}</p>}
      <button type="button" disabled={!styled} onClick={() => apply(null)}>Reset style</button>
    </div>
  </details>;
}
