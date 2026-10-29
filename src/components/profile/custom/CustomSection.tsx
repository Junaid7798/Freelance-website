import type { CSSProperties, ReactElement } from 'react';
import type { LayoutSection, ProfileBlock } from '@/lib/types';
import { previewEditAnnotation, samePreviewTarget, type PreviewEditTarget } from '@/lib/studio/previewEditing';
import type { ProfileProps } from '../types';
import { CustomBlock } from './CustomBlock';
import { CustomCarousel } from './CustomCarousel';
import { sectionAppearance } from './appearance';
import { cardRuns, fullRowCards } from './layout';

interface Props extends ProfileProps {
  section: LayoutSection;
  blocks: ProfileBlock[];
  ordinal: number;
}

export function CustomSection({ section, blocks, ordinal, editing, ...props }: Props): ReactElement | null {
  if (!blocks.length && !editing) return null;
  const label = blocks.find(block => block.type === 'header_text' && block.title)?.title || `Section ${ordinal}`;
  const target: PreviewEditTarget = { kind: 'section', sectionId: section.id };
  const staticPreview = Boolean(props.preview && !props.interactivePreview);
  const fullRows = fullRowCards(blocks);
  const renderBlock = (block: ProfileBlock): ReactElement => <CustomBlock key={block.id} {...props} block={block} section={section} editing={editing} solitary={section.arrangement === 'grid' && fullRows.has(block.id)} />;
  const appearance = sectionAppearance(props.profile.pageLayout, section.id);
  const style = { '--custom-mobile-columns': section.mobileColumns, '--custom-wide-columns': section.columns, ...appearance?.style } as CSSProperties;
  return <section className="custom-section" aria-label={label} style={style} data-arrangement={section.arrangement}
    data-gap={section.gap} data-align={section.align} data-space={section.spaceAbove} data-surface={section.surface}
    data-width={section.width} data-aspect={section.aspect} {...appearance?.attributes}>
    {editing && <button type="button" className="custom-section-edit" aria-label={`Edit ${label}`}
      aria-pressed={samePreviewTarget(editing.selectedTarget, target)} data-edit-target={previewEditAnnotation(editing, target)} onClick={() => editing.onEdit(target)}>Edit section</button>}
    <div className="custom-section-content">{section.arrangement === 'carousel'
      ? cardRuns(blocks).map(run => run.cards ? <CustomCarousel key={run.blocks[0].id} label={label} editing={staticPreview}>{run.blocks.map(renderBlock)}</CustomCarousel> : renderBlock(run.blocks[0]))
      : blocks.map(renderBlock)}</div>
  </section>;
}
