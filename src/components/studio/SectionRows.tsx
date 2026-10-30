import { Fragment, useId, useRef, useState, type ReactElement } from 'react';
import type { CreatorProfile, LayoutSection, ProfileBlock } from '@/lib/types';
import type { ContentAction, ContentPatch } from '@/lib/studio/contentHistory';
import { addSection, deleteSection, duplicateSection, moveSection, updateSection, type SectionMutationResult } from '@/lib/studio/pageLayout';
import { MAX_LAYOUT_SECTIONS } from '@/lib/studio/sectionOrder';
import { SECTION_PRESETS } from '@/lib/studio/sectionPresets';
import { BlockMenu, type BlockMenuItem } from './BlockMenu';
import { sectionStyleOf, updateSectionStyle } from '@/lib/studio/appearanceStyle';
import { SectionSettings } from './SectionSettings';

interface Props {
  profile: CreatorProfile; onCommit: (action: ContentAction, title: string, next: ContentPatch) => void;
  renderBlock: (block: ProfileBlock, index: number, section: LayoutSection, items: BlockMenuItem[]) => ReactElement;
  onMove: (block: ProfileBlock, sectionId: string) => void; onSelectSection: (id: string) => void;
  beginEdit?: () => void; endEdit?: () => void;
  /** Offer section fill and dividers (freeform pages on a server that accepts them). */
  styling?: boolean;
}
const EMPTY_SECTIONS: LayoutSection[] = [];
const MAX_BLOCKS = 60;

export function SectionRows({ profile, onCommit, renderBlock, onMove, onSelectSection, beginEdit, endEdit, styling }: Props): ReactElement {
  const [menu, setMenu] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [presetId, setPresetId] = useState('');
  const presetControlId = useId();
  const settings = useRef(new Map<string, HTMLDetailsElement>());
  const sections = profile.pageLayout?.sections ?? EMPTY_SECTIONS;
  const openSettings = (id: string): void => {
    const target = settings.current.get(id);
    if (!target) return;
    target.open = true;
    onSelectSection(id);
    target.querySelector<HTMLElement>('input')?.focus();
  };
  const apply = (result: SectionMutationResult, action: ContentAction, title: string): void => {
    if (!result.ok) { setError(result.error); return; }
    setError('');
    onCommit(action, title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
    if (result.sectionId) {
      onSelectSection(result.sectionId);
      if (action !== 'section-edit' && action !== 'style') requestAnimationFrame(() => openSettings(result.sectionId!));
    }
  };
  const addSelectedSection = (): void => {
    const preset = SECTION_PRESETS.find(item => item.id === presetId);
    if (presetId && !preset) { setError('Choose an available section starting point.'); return; }
    const added = addSection(profile);
    if (!added.ok || !added.sectionId || !preset) { apply(added, 'section-add', 'Section'); return; }
    apply(updateSection(added.profile, added.sectionId, preset.settings), 'section-add', preset.label);
  };
  return <>
    {sections.map((section, sectionIndex) => {
      const label = section.name || `Section ${sectionIndex + 1}`;
      const sectionBlocks = profile.blocks.filter(block => block.metadata?.section === section.id);
      const atSectionLimit = sections.length >= MAX_LAYOUT_SECTIONS;
      const atBlockLimit = profile.blocks.length + sectionBlocks.length > MAX_BLOCKS;
      const items: BlockMenuItem[] = [
        { id: 'settings', label: 'Settings', icon: null, disabled: false, onSelect: () => openSettings(section.id) },
        { id: 'up', label: 'Move up', icon: null, disabled: sectionIndex === 0, onSelect: () => apply(moveSection(profile, section.id, -1), 'section-edit', label) },
        { id: 'down', label: 'Move down', icon: null, disabled: sectionIndex === sections.length - 1, onSelect: () => apply(moveSection(profile, section.id, 1), 'section-edit', label) },
        { id: 'duplicate', label: atBlockLimit ? 'Duplicate section — Exceeds 60 content blocks' : 'Duplicate section', icon: null, disabled: atSectionLimit || atBlockLimit, onSelect: () => apply(duplicateSection(profile, section.id), 'section-duplicate', label) },
        { id: 'delete', label: sections.length === 1 ? 'Delete — A page needs at least one section' : 'Delete section', icon: null, disabled: sections.length === 1, danger: true, onSelect: () => apply(deleteSection(profile, section.id), 'section-delete', label) },
      ];
      return <Fragment key={section.id}>
        <li className="studio-custom-section" data-section-id={section.id}>
          <div className="studio-custom-section-heading"><strong>{label}</strong><span>{section.arrangement} · {section.columns} {section.columns === 1 ? 'column' : 'columns'}</span>
            <BlockMenu blockId={section.id} title={label} items={items} open={menu === section.id} onOpen={() => setMenu(section.id)} onClose={() => setMenu(null)} />
          </div>
          <details ref={node => { if (node) settings.current.set(section.id, node); else settings.current.delete(section.id); }} data-section-settings={section.id} onToggle={event => { if (event.currentTarget.open) onSelectSection(section.id); }}><summary>Section settings</summary>
            <SectionSettings section={section} beginEdit={beginEdit} endEdit={endEdit}
              appearance={styling && profile.pageLayout?.version === 2 ? { style: sectionStyleOf(profile, section.id), onChange: patch => apply(updateSectionStyle(profile, section.id, patch), 'style', label) } : undefined} onChange={patch => apply(updateSection(profile, section.id, patch), 'section-edit', label)} />
          </details>
          {sectionBlocks.length === 0 && <p className="studio-hint">Empty section. Move content here or add a new item.</p>}
        </li>
        {sectionBlocks.map(block => renderBlock(block, profile.blocks.findIndex(item => item.id === block.id), section, sections.map((target, index) => ({
          id: `section-${target.id}`, label: `Move to section: ${target.name || `Section ${index + 1}`}`, icon: null, disabled: target.id === section.id,
          onSelect: () => onMove(block, target.id),
        }))))}
      </Fragment>;
    })}
    <li className="studio-section-add">
      <label htmlFor={presetControlId}>New section layout</label>
      <select id={presetControlId} value={presetId} disabled={sections.length >= MAX_LAYOUT_SECTIONS} onChange={event => setPresetId(event.target.value)}>
        <option value="">Blank section</option>
        {SECTION_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
      </select>
      <button type="button" disabled={sections.length >= MAX_LAYOUT_SECTIONS} onClick={addSelectedSection}>Add section</button>
      {sections.length >= MAX_LAYOUT_SECTIONS && <p className="studio-hint">A page supports at most 12 sections.</p>}
      {error && <p role="alert">{error}</p>}
    </li>
  </>;
}
