import { useState, type ReactElement } from 'react';
import type { LayoutSection } from '@/lib/types';
import type { SectionPatch } from '@/lib/studio/pageLayout';
import { SECTION_PRESETS } from '@/lib/studio/sectionPresets';
import type { SectionStyle } from '@/lib/creatorAppearanceTypes';
import type { StylePatch } from '@/lib/studio/appearanceStyle';
import { AppearanceColorControl } from './AppearanceColorControl';
import { Field, Select, Toggle } from './Fields';

interface Props {
  section: LayoutSection; onChange: (patch: SectionPatch) => void; beginEdit?: () => void; endEdit?: () => void;
  /** Present only on a freeform (version 2) page whose server accepts it. */
  appearance?: { style: SectionStyle; onChange: (patch: StylePatch<SectionStyle> | null) => void };
}
const DIVIDERS = [{ value: '', label: 'Default' }, { value: 'none', label: 'None' }, { value: 'top', label: 'Above' }, { value: 'bottom', label: 'Below' }, { value: 'both', label: 'Above and below' }] as const;
const options = <const T extends string>(values: readonly T[]): { value: T; label: string }[] => values.map(value => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }));

export function SectionSettings({ section, onChange, beginEdit, endEdit, appearance }: Props): ReactElement {
  const [nameEdit, setNameEdit] = useState({ id: section.id, value: '', editing: false });
  const name = nameEdit.id === section.id && nameEdit.editing ? nameEdit.value : section.name ?? '';
  return <div className="studio-section-settings">
    <fieldset className="studio-inline-options"><legend>Section starting points</legend>
      {SECTION_PRESETS.map(preset => <button key={preset.id} type="button" onClick={() => onChange({ ...preset.settings })}>{preset.label}</button>)}
    </fieldset>
    <p className="studio-hint">A starting point changes section layout, not content or images. You can adjust each setting below.</p>
    <Field label="Section name" fieldId={`section-name-${section.id}`} value={name} maxLength={40} hint="Only you see this name in the editor."
      onFocus={() => { setNameEdit({ id: section.id, value: name, editing: true }); beginEdit?.(); }}
      onBlur={() => { setNameEdit({ id: section.id, value: name, editing: false }); endEdit?.(); }}
      onChange={value => { setNameEdit({ id: section.id, value, editing: true }); onChange({ name: value }); }} />
    <Select label="Arrangement" value={section.arrangement} options={options(['list', 'grid', 'carousel'])} onChange={arrangement => onChange({ arrangement })} />
    <Select label="Desktop columns" value={String(section.columns)} options={options(['1', '2', '3', '4'])} onChange={value => onChange({ columns: Number(value) as LayoutSection['columns'] })} />
    <Select label="Mobile columns" value={String(section.mobileColumns)} options={options(['1', '2'])} onChange={value => onChange({ mobileColumns: Number(value) as LayoutSection['mobileColumns'] })} />
    {appearance && <details data-section-style={section.id}><summary>Section style</summary>
      <AppearanceColorControl label="Section fill" value={appearance.style.fill} onChange={fill => appearance.onChange({ fill })} />
      <Select label="Divider" value={appearance.style.divider ?? ''} options={DIVIDERS} onChange={value => appearance.onChange({ divider: value === '' ? undefined : value })} />
      <Toggle label="Accent rule above the heading" checked={appearance.style.accentRule === true} onChange={checked => appearance.onChange({ accentRule: checked ? true : undefined })} />
      <button type="button" disabled={Object.keys(appearance.style).length === 0} onClick={() => appearance.onChange(null)}>Reset section style</button>
    </details>}
    <details><summary>Show all section settings</summary>
      <Select label="Image aspect" value={section.aspect} options={options(['auto', 'square', 'portrait', 'landscape'])} onChange={aspect => onChange({ aspect })} />
      <Select label="Gap" value={section.gap} options={options(['tight', 'normal', 'roomy'])} onChange={gap => onChange({ gap })} />
      <Select label="Space above" value={section.spaceAbove} options={[{ value: 'none', label: 'None' }, { value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} onChange={spaceAbove => onChange({ spaceAbove })} />
      <Select label="Alignment" value={section.align} options={options(['start', 'center'])} onChange={align => onChange({ align })} />
      <Select label="Surface" value={section.surface} options={options(['none', 'tint', 'card', 'inverse'])} onChange={surface => onChange({ surface })} />
      <Select label="Width" value={section.width} options={[{ value: 'content', label: 'Content' }, { value: 'full-bleed', label: 'Full bleed' }]} onChange={width => onChange({ width })} />
    </details>
  </div>;
}
